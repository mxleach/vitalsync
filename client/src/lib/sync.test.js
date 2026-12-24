import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyChanges, findChanges, hasChanges, NOTHING_SAVED } from './sync.js';

const pain = (id, level) => ({ id, level });
const state = (painEntries, settings = {}) => ({
  ...NOTHING_SAVED,
  painEntries,
  settings,
  snoozed: {},
  checkInStatus: {},
});

test('only what changed is sent', () => {
  const before = state([pain('a', 1), pain('b', 2), pain('c', 3)]);
  const after = state([pain('a', 1), pain('b', 9), pain('d', 4)]);
  assert.deepEqual(findChanges(before, after), {
    upserts: { painEntries: [pain('b', 9), pain('d', 4)] },
    deletes: { painEntries: ['c'] },
  });
  assert.equal(hasChanges(findChanges(after, structuredClone(after))), false);
});

test('settings changes travel without any entries', () => {
  const changes = findChanges(state([]), state([], { gauge: 'bar' }));
  assert.equal(changes.preferences.settings.gauge, 'bar');
  assert.deepEqual(changes.upserts, {});
});

test('unsaved edits survive newer entries arriving from another device', () => {
  const synced = state([pain('a', 1), pain('b', 2)]);
  const mine = findChanges(synced, state([pain('a', 7)]));
  const theirs = state([pain('a', 1), pain('b', 2), pain('c', 3)]);
  assert.deepEqual(applyChanges(theirs, mine).painEntries, [pain('a', 7), pain('c', 3)]);
});
