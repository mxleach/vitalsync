import { Router } from 'express';
import { HttpError } from '../middleware/errors.js';
import { RECORDS } from '../models/records.js';

const HIDDEN = '-_id -userId';
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readList(group, name) {
  const list = group?.[name] ?? [];
  if (!Array.isArray(list)) throw new HttpError(400, `${name} should be a list`);
  return list;
}

async function toWrite(Model, userId, item) {
  const doc = new Model({ ...item, userId });
  await doc.validate();
  const { _id, ...record } = doc.toObject();
  return {
    replaceOne: { filter: { userId, id: record.id }, replacement: record, upsert: true },
  };
}

export function trackerRoutes() {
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
    const userId = req.user._id;

    // Validate everything first, so a bad item can't leave a half-finished save.
    const work = await Promise.all(
      Object.entries(RECORDS).map(async ([name, Model]) => ({
        Model,
        writes: await Promise.all(
          readList(upserts, name).map((item) => toWrite(Model, userId, item)),
        ),
        removed: readList(deletes, name).map(String),
      })),
    );
    if (preferences !== undefined && !isPlainObject(preferences))
      throw new HttpError(400, 'preferences should be an object');

    for (const { Model, writes, removed } of work) {
      if (writes.length) await Model.bulkWrite(writes);
      if (removed.length) await Model.deleteMany({ userId, id: { $in: removed } });
    }
    if (preferences) {
      req.user.preferences = preferences;
      await req.user.save();
    }
    res.status(204).end();
  });

  return router;
}
