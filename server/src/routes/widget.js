import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../middleware/errors.js';
import { requireUser } from '../middleware/requireUser.js';
import { RECORDS } from '../models/records.js';
import { User } from '../models/User.js';

const TWO_DAYS = 2 * 86_400_000;
const HIDDEN = '-_id -userId';
const hash = (token) => createHash('sha256').update(token).digest('hex');

// The widget can't use the login cookie, so it gets its own key. The key can only read
// this summary, and only its hash is stored.
export function widgetRoutes(config) {
  const router = Router();
  const signedIn = requireUser(config);

  router.post('/token', signedIn, async (req, res) => {
    const token = randomBytes(24).toString('base64url');
    req.user.widgetTokenHash = hash(token);
    await req.user.save();
    res.status(201).json({ token });
  });

  router.delete('/token', signedIn, async (req, res) => {
    req.user.widgetTokenHash = undefined;
    await req.user.save();
    res.status(204).end();
  });

  router.get('/summary', rateLimit({ windowMs: 60_000, limit: 30 }), async (req, res) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    const user =
      scheme === 'Bearer' &&
      token &&
      (await User.findOne({ widgetTokenHash: hash(token) }));
    if (!user) throw new HttpError(401, 'That widget key isn’t valid');

    const { labels, medicines, doses, painEntries } = RECORDS;
    const own = { userId: user._id };
    const [activeLabels, scheduled, recentDoses, lastEntry] = await Promise.all([
      labels
        .find({ ...own, archived: { $ne: true } })
        .select('id name color -_id')
        .sort('_id')
        .lean(),
      medicines
        .find({ ...own, kind: 'scheduled', archived: { $ne: true } })
        .select('id name dosage times days createdAt -_id')
        .lean(),
      doses
        .find({ ...own, slot: { $ne: null }, takenAt: { $gte: Date.now() - TWO_DAYS } })
        .select('medicineId slot -_id')
        .lean(),
      painEntries.findOne(own).sort('-at').select(HIDDEN).lean(),
    ]);
    // The phone works out what's due, because only it knows the time zone.
    res.json({
      labels: activeLabels,
      medicines: scheduled,
      doses: recentDoses,
      lastEntry,
    });
  });

  return router;
}
