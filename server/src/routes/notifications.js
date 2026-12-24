import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isTimeZone } from '../lib/localTime.js';
import { isPushEndpoint, pushKeys, sendToUser } from '../lib/push.js';
import { HttpError } from '../middleware/errors.js';
import { Device } from '../models/notifications.js';

const CHOICES = ['medicines', 'checkIns', 'helpers', 'hideDetails'];
const MAX_DEVICES = 10;

export function notificationRoutes(config) {
  const router = Router();

  router.get('/', async (req, res) => {
    const { publicKey } = await pushKeys();
    res.json({ publicKey, choices: req.user.notifications, timeZone: req.user.timeZone });
  });

  router.patch('/', async (req, res) => {
    const body = req.body ?? {};
    for (const name of CHOICES)
      if (typeof body[name] === 'boolean') req.user.notifications[name] = body[name];
    if (isTimeZone(body.timeZone)) req.user.timeZone = body.timeZone;
    await req.user.save();
    res.status(204).end();
  });

  // A phone someone else logged into moves over to them.
  router.put('/device', async (req, res) => {
    const { endpoint, keys } = req.body ?? {};
    if (
      typeof endpoint !== 'string' ||
      !isPushEndpoint(endpoint) ||
      typeof keys?.p256dh !== 'string' ||
      typeof keys?.auth !== 'string'
    )
      throw new HttpError(400, 'This browser’s notifications aren’t supported');
    const userId = req.user._id;
    await Device.findOneAndUpdate(
      { endpoint },
      { $set: { userId, keys: { p256dh: keys.p256dh, auth: keys.auth } } },
      { upsert: true, runValidators: true },
    );
    const extra = await Device.find({ userId })
      .sort('-_id')
      .skip(MAX_DEVICES)
      .select('_id');
    await Device.deleteMany({ _id: { $in: extra } });
    res.status(204).end();
  });

  router.delete('/device', async (req, res) => {
    await Device.deleteOne({
      endpoint: String(req.body?.endpoint),
      userId: req.user._id,
    });
    res.status(204).end();
  });

  router.post(
    '/test',
    rateLimit({ windowMs: 60_000, limit: 5, message: { error: 'Give it a minute.' } }),
    async (req, res) => {
      const sent = await sendToUser(
        req.user,
        { title: 'VitalSync', body: 'Notifications are working.', url: '/' },
        config,
      );
      if (!sent)
        throw new HttpError(502, 'It couldn’t be sent. Turn it off and on again.');
      res.status(204).end();
    },
  );

  return router;
}
