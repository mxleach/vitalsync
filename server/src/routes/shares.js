import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { saveRecords } from '../lib/saveRecords.js';
import { HttpError } from '../middleware/errors.js';
import { requireUser } from '../middleware/requireUser.js';
import { RECORDS } from '../models/records.js';
import { Share } from '../models/Share.js';
import { User } from '../models/User.js';

const INVITE_DAYS = 7;
const MAX_SHARES = 20;
const HIDDEN = '-_id -userId';
const EDITABLE = ['painEntries', 'periods', 'doses', 'events'];
const NOTES = ' -note -helped -worsened';
const hash = (token) => createHash('sha256').update(token).digest('hex');
const nameOf = (user) => user?.name || 'Someone';

async function findInvite(token) {
  const share =
    typeof token === 'string' &&
    (await Share.findOne({
      inviteHash: hash(token),
      inviteExpiresAt: { $gt: new Date() },
    }).populate('ownerId', 'name'));
  if (!share)
    throw new HttpError(
      404,
      'That invite has expired or was already used. Ask for a new one.',
    );
  return share;
}

// Someone who edits needs to see what they're changing, so editing turns everything on,
// and hiding anything turns editing off.
function readPermissions(body) {
  const { medicines, notes, edit } = body ?? {};
  if (edit === true) return { medicines: true, notes: true, edit: true };
  return {
    ...(typeof medicines === 'boolean' && { medicines }),
    ...(typeof notes === 'boolean' && { notes }),
    ...((edit === false || medicines === false || notes === false) && { edit: false }),
  };
}

export function shareRoutes(config) {
  const router = Router();
  const signedIn = requireUser(config);
  const limitGuesses = rateLimit({
    windowMs: 15 * 60_000,
    limit: config.authAttempts ?? 30,
  });

  router.param('id', (req, res, next, id) => {
    next(mongoose.isValidObjectId(id) ? undefined : new HttpError(404, 'Not found'));
  });

  router.get('/', signedIn, async (req, res) => {
    const me = req.user._id;
    const [mine, theirs] = await Promise.all([
      Share.find({
        ownerId: me,
        $or: [{ viewerId: { $ne: null } }, { inviteExpiresAt: { $gt: new Date() } }],
      })
        .sort('_id')
        .populate('viewerId', 'name'),
      Share.find({ viewerId: me }).sort('_id').populate('ownerId', 'name'),
    ]);
    res.json({
      sharedByMe: mine.map((s) => ({
        id: s.id,
        name: s.viewerId && nameOf(s.viewerId),
        medicines: s.medicines,
        notes: s.notes,
        edit: s.edit,
      })),
      sharedWithMe: theirs.map((s) => ({ id: s.id, name: nameOf(s.ownerId) })),
    });
  });

  router.post('/', signedIn, async (req, res) => {
    if ((await Share.countDocuments({ ownerId: req.user._id })) >= MAX_SHARES)
      throw new HttpError(400, 'You’ve reached the sharing limit. Remove someone first.');
    const token = randomBytes(24).toString('base64url');
    await Share.create({
      ...readPermissions(req.body),
      ownerId: req.user._id,
      inviteHash: hash(token),
      inviteExpiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
    });
    res.status(201).json({ token });
  });

  // Shown before logging in, so people know whose invite they're opening.
  router.post('/invite', limitGuesses, async (req, res) => {
    const share = await findInvite(req.body?.token);
    res.json({ name: nameOf(share.ownerId), canEdit: share.edit });
  });

  router.post('/accept', limitGuesses, signedIn, async (req, res) => {
    const share = await findInvite(req.body?.token);
    const ownerId = share.ownerId._id;
    if (ownerId.equals(req.user._id))
      throw new HttpError(
        400,
        'This is your own invite. Send the link to the person you want to share with.',
      );

    // Matching on the hash again means two people can't both claim one link.
    const claimed = await Share.findOneAndUpdate(
      { _id: share._id, inviteHash: share.inviteHash },
      { $set: { viewerId: req.user._id }, $unset: { inviteHash: 1, inviteExpiresAt: 1 } },
    );
    if (!claimed)
      throw new HttpError(404, 'That invite was already used. Ask for a new one.');
    await Share.deleteMany({ ownerId, viewerId: req.user._id, _id: { $ne: share._id } });
    res.json({ id: share.id });
  });

  router.patch('/:id', signedIn, async (req, res) => {
    const share = await Share.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user._id },
      { $set: readPermissions(req.body) },
    );
    if (!share) throw new HttpError(404, 'Not found');
    res.status(204).end();
  });

  // The owner can take access away, and the viewer can leave.
  router.delete('/:id', signedIn, async (req, res) => {
    const me = req.user._id;
    await Share.deleteOne({
      _id: req.params.id,
      $or: [{ ownerId: me }, { viewerId: me }],
    });
    res.status(204).end();
  });

  router.get('/:id/log', signedIn, async (req, res) => {
    const share = await Share.findOne({ _id: req.params.id, viewerId: req.user._id });
    const owner = share && (await User.findById(share.ownerId));
    if (!owner) throw new HttpError(404, 'This log isn’t shared with you anymore');

    const own = { userId: owner._id };
    const fields = share.notes ? HIDDEN : HIDDEN + NOTES;
    const read = (name) => RECORDS[name].find(own).select(fields).sort('_id').lean();
    const [labels, painEntries, periods, doses, events] = await Promise.all([
      RECORDS.labels.find(own).select('id name color archived -_id').sort('_id').lean(),
      read('painEntries'),
      read('periods'),
      share.medicines ? read('doses') : [],
      share.notes ? read('events') : [],
    ]);
    // Their captions come along, so a 6 means what it means to them.
    const { captionSet, levelCaptions } = owner.preferences?.settings ?? {};
    res.json({
      name: nameOf(owner),
      canEdit: share.edit,
      settings: { captionSet, levelCaptions },
      labels,
      painEntries,
      periods,
      doses,
      events,
    });
  });

  router.patch('/:id/log', signedIn, async (req, res) => {
    const share = await Share.findOne({
      _id: req.params.id,
      viewerId: req.user._id,
      edit: true,
    });
    if (!share) throw new HttpError(403, 'You can’t make changes to this log anymore');
    const commit = await saveRecords({
      ownerId: share.ownerId,
      editor: req.user,
      collections: EDITABLE,
      changes: req.body,
    });
    await commit();
    res.status(204).end();
  });

  return router;
}
