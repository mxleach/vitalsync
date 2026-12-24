import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { confirmationEmail } from '../email.js';
import { HttpError } from '../middleware/errors.js';
import { requireUser, SESSION_COOKIE } from '../middleware/requireUser.js';
import { Device } from '../models/notifications.js';
import { RECORDS } from '../models/records.js';
import { Share } from '../models/Share.js';
import { User } from '../models/User.js';

const SESSION_DAYS = 90;
const MIN_PASSWORD = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything past this
const UNUSED_HASH = bcrypt.hashSync('no such user', 12);

const CONFIRM_PURPOSE = 'confirm-email';
const MAX_NAME = 80;

// Strings only: an object like { "$ne": null } must never reach a query.
function readCredentials({ email, password } = {}) {
  if (typeof email !== 'string' || typeof password !== 'string')
    throw new HttpError(400, 'Enter an email and a password');
  return { email: email.trim().toLowerCase(), password };
}

function readName(name) {
  if (typeof name !== 'string' || !name.trim())
    throw new HttpError(400, 'Enter your name');
  if (name.trim().length > MAX_NAME) throw new HttpError(400, 'That name is too long');
  return name.trim();
}

function checkNewPassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD)
    throw new HttpError(400, `Use at least ${MIN_PASSWORD} characters for your password`);
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES)
    throw new HttpError(400, 'That password is too long');
}

export function authRoutes(config) {
  const router = Router();
  const signedIn = requireUser(config);
  const limitAttempts = rateLimit({
    windowMs: 15 * 60_000,
    limit: config.authAttempts ?? 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many tries. Wait a few minutes and try again.' },
  });

  const limitEmails = rateLimit({
    windowMs: 60 * 60_000,
    limit: config.emailsPerHour ?? 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'That’s a lot of emails. Try again in an hour.' },
  });

  const publicUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    needsConfirmation: Boolean(config.sendEmail) && !user.emailConfirmedAt,
    hasWidget: Boolean(user.widgetTokenHash),
  });

  async function sendConfirmation(user) {
    const token = jwt.sign(
      { purpose: CONFIRM_PURPOSE, email: user.email },
      config.jwtSecret,
      { subject: user.id, expiresIn: '24h' },
    );
    const link = `${config.appUrl}/?confirm=${token}`;
    await config.sendEmail({
      to: user.email,
      ...confirmationEmail({ name: user.name, link }),
    });
  }

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
  };

  function startSession(res, user) {
    const token = jwt.sign({ version: user.sessionVersion }, config.jwtSecret, {
      subject: user.id,
      expiresIn: `${SESSION_DAYS}d`,
    });
    res.cookie(SESSION_COOKIE, token, {
      ...cookieOptions,
      maxAge: SESSION_DAYS * 86_400_000,
    });
  }

  router.post('/signup', limitAttempts, async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const name = readName(req.body.name);
    checkNewPassword(password);
    if (await User.exists({ email }))
      throw new HttpError(409, 'That email already has an account. Try logging in.');

    const user = new User({ email, name });
    await user.setPassword(password);
    await user.save();
    startSession(res, user);
    // A mail problem shouldn't block the account. They can ask for another from the banner.
    if (config.sendEmail)
      sendConfirmation(user).catch((error) =>
        console.error('Confirmation email failed:', error),
      );
    res.status(201).json({ user: publicUser(user) });
  });

  router.post('/login', limitAttempts, async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const user = await User.findOne({ email });
    // Compare either way, so response time doesn't reveal which emails have accounts.
    const matches = await bcrypt.compare(password, user?.passwordHash ?? UNUSED_HASH);
    if (!user || !matches)
      throw new HttpError(401, 'That email and password don’t match');
    startSession(res, user);
    res.json({ user: publicUser(user) });
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.status(204).end();
  });

  // Opening the app starts the 90 days over, so regular use never logs anyone out.
  router.get('/me', signedIn, (req, res) => {
    startSession(res, req.user);
    res.json({ user: publicUser(req.user) });
  });

  router.patch('/me', signedIn, async (req, res) => {
    req.user.name = readName(req.body?.name);
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  });

  router.post('/confirm', limitAttempts, async (req, res) => {
    let payload;
    try {
      payload = jwt.verify(req.body?.token, config.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(400, 'That link has expired or isn’t valid');
    }
    const isConfirmLink = payload.purpose === CONFIRM_PURPOSE;
    const user =
      isConfirmLink && (await User.findOne({ _id: payload.sub, email: payload.email }));
    if (!user) throw new HttpError(400, 'That link has expired or isn’t valid');

    user.emailConfirmedAt ??= new Date();
    await user.save();
    res.status(204).end();
  });

  router.post('/confirm/resend', limitEmails, signedIn, async (req, res) => {
    if (!config.sendEmail) throw new HttpError(503, 'Email isn’t set up yet');
    if (!req.user.emailConfirmedAt) {
      try {
        await sendConfirmation(req.user);
      } catch (error) {
        console.error('Confirmation email failed:', error);
        throw new HttpError(502, 'The email couldn’t be sent. Try again later.');
      }
    }
    res.status(204).end();
  });

  router.post('/password', limitAttempts, signedIn, async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (
      typeof currentPassword !== 'string' ||
      !(await req.user.checkPassword(currentPassword))
    )
      throw new HttpError(403, 'Your current password doesn’t match');
    checkNewPassword(newPassword);
    await req.user.setPassword(newPassword);
    req.user.sessionVersion += 1;
    await req.user.save();
    // Logged-out devices shouldn't keep getting health notifications.
    await Device.deleteMany({ userId: req.user._id });
    startSession(res, req.user);
    res.status(204).end();
  });

  router.delete('/me', limitAttempts, signedIn, async (req, res) => {
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !(await req.user.checkPassword(password)))
      throw new HttpError(403, 'That password doesn’t match');
    await Share.deleteMany({
      $or: [{ ownerId: req.user._id }, { viewerId: req.user._id }],
    });
    await Device.deleteMany({ userId: req.user._id });
    await Promise.all(
      Object.values(RECORDS).map((Model) => Model.deleteMany({ userId: req.user._id })),
    );
    await req.user.deleteOne();
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.status(204).end();
  });

  return router;
}
