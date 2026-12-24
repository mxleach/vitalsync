export const COLLECTIONS = [
  'labels',
  'medicines',
  'doses',
  'painEntries',
  'periods',
  'events',
];
const PREFERENCES = ['settings', 'snoozed', 'checkInStatus'];

const isSame = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const pickPreferences = (state) =>
  Object.fromEntries(PREFERENCES.map((key) => [key, state[key]]));

// What the server has for someone who just signed up.
export const NOTHING_SAVED = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));

// Everything that changed between two states, in the shape PATCH /api/tracker expects.
export function findChanges(before, after) {
  const changes = { upserts: {}, deletes: {} };
  for (const name of COLLECTIONS) {
    const old = new Map(before[name].map((item) => [item.id, item]));
    const upserts = after[name].filter((item) => !isSame(old.get(item.id), item));
    const kept = new Set(after[name].map((item) => item.id));
    const deletes = [...old.keys()].filter((id) => !kept.has(id));
    if (upserts.length) changes.upserts[name] = upserts;
    if (deletes.length) changes.deletes[name] = deletes;
  }
  if (!isSame(pickPreferences(before), pickPreferences(after)))
    changes.preferences = pickPreferences(after);
  return changes;
}

export const hasChanges = ({ upserts, deletes, preferences }) =>
  Object.keys(upserts).length + Object.keys(deletes).length > 0 || Boolean(preferences);

export function applyChanges(state, { upserts, deletes, preferences }) {
  const next = { ...state, ...preferences };
  for (const name of COLLECTIONS) {
    const incoming = new Map((upserts[name] ?? []).map((item) => [item.id, item]));
    const removed = new Set(deletes[name] ?? []);
    const updated = state[name]
      .filter((item) => !removed.has(item.id))
      .map((item) => {
        const replacement = incoming.get(item.id);
        incoming.delete(item.id);
        return replacement ?? item;
      });
    next[name] = [...updated, ...incoming.values()];
  }
  return next;
}
