import { Router } from 'express';
import { alertAboutChanges } from '../lib/shareAlerts.js';
import { saveRecords } from '../lib/saveRecords.js';
import { HttpError } from '../middleware/errors.js';
import { RECORDS } from '../models/records.js';

const HIDDEN = '-_id -userId';
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function trackerRoutes(config) {
  const router = Router();

  router.get('/', async (req, res) => {
    const names = Object.keys(RECORDS);
    const lists = await Promise.all(
      names.map((name) =>
        RECORDS[name].find({ userId: req.user._id }).select(HIDDEN).sort('_id').lean(),
      ),
    );
    res.json({
      ...Object.fromEntries(names.map((name, i) => [name, lists[i]])),
      preferences: req.user.preferences,
    });
  });

  // The client sends only what changed since its last sync.
  router.patch('/', async (req, res) => {
    const { upserts, deletes, preferences } = req.body ?? {};
    const commit = await saveRecords({
      ownerId: req.user._id,
      editor: req.user,
      collections: Object.keys(RECORDS),
      changes: { upserts, deletes },
    });
    if (preferences !== undefined && !isPlainObject(preferences))
      throw new HttpError(400, 'preferences should be an object');

    const changes = await commit();
    if (preferences) {
      req.user.preferences = preferences;
      await req.user.save();
    }
    // The person saving shouldn't wait on other people's phones.
    alertAboutChanges({ ownerId: req.user._id, editor: req.user, changes }, config).catch(
      (error) => console.error('Alerts failed:', error),
    );
    res.status(204).end();
  });

  return router;
}
