import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daysBetween, groupDays, monthsBetween } from './periods.js';

test('picked days group into unbroken stretches, across months and clock changes', () => {
  assert.deepEqual(
    groupDays(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-07', '2026-03-08']),
    [
      { start: '2026-02-27', end: '2026-03-01' },
      { start: '2026-03-07', end: '2026-03-08' },
    ],
  );
  assert.equal(daysBetween('2026-01-01', '2026-12-31').length, 365);
  assert.deepEqual(monthsBetween('2025-12', '2026-02'), [
    '2025-12',
    '2026-01',
    '2026-02',
  ]);
});
