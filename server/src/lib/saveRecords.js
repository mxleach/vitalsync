import { HttpError } from '../middleware/errors.js';
import { RECORDS } from '../models/records.js';

function readList(group, name) {
  const list = group?.[name] ?? [];
  if (!Array.isArray(list)) throw new HttpError(400, `${name} should be a list`);
  return list;
}

// Who added or changed an entry is decided here. Whatever the client says about it is
// ignored, so nobody can sign an entry as someone else.
function creditsFor(existing, { ownerId, editor }) {
  const isOwner = editor._id.equals(ownerId);
  const credit = { id: editor.id, name: editor.name || 'Someone', at: Date.now() };
  if (!existing) return { addedBy: isOwner ? undefined : credit, editedBy: undefined };
  // An owner working on their own entries doesn't need a credit on each one.
  const isJustTheirs = isOwner && !existing.addedBy && !existing.editedBy;
  return { addedBy: existing.addedBy, editedBy: isJustTheirs ? undefined : credit };
}

async function planSave(name, { upserts, deletes }, who) {
  const Model = RECORDS[name];
  const items = readList(upserts, name);
  const userId = who.ownerId;
  const ids = items.map((item) => String(item?.id));
  const saved = ids.length ? await Model.find({ userId, id: { $in: ids } }).lean() : [];
  const existing = new Map(saved.map((record) => [record.id, record]));

  const changes = [];
  const writes = await Promise.all(
    items.map(async (item) => {
      const credits = creditsFor(existing.get(String(item?.id)), who);
      const doc = new Model({ ...item, ...credits, userId });
      await doc.validate();
      const { _id, ...record } = doc.toObject();
      changes.push({ collection: name, before: existing.get(record.id), after: record });
      return {
        replaceOne: {
          filter: { userId, id: record.id },
          replacement: record,
          upsert: true,
        },
      };
    }),
  );
  return { Model, writes, changes, removed: readList(deletes, name).map(String) };
}

// Resolves to a commit function. Validates everything before writing, so a bad item can't leave a half-finished save.
export async function saveRecords({ ownerId, editor, collections, changes }) {
  const who = { ownerId, editor };
  const plans = await Promise.all(
    collections.map((name) => planSave(name, changes ?? {}, who)),
  );
  return async function commit() {
    for (const { Model, writes, removed } of plans) {
      if (writes.length) await Model.bulkWrite(writes);
      if (!removed.length) continue;
      await Model.deleteMany({
        userId: ownerId,
        id: { $in: removed },
        // Helpers can only take back what they added themselves.
        ...(!editor._id.equals(ownerId) && { 'addedBy.id': editor.id }),
      });
    }
    return plans.flatMap((plan) => plan.changes);
  };
}
