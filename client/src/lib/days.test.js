import assert from 'node:assert/strict';
import { test } from 'node:test';
import { previousDay, summarizeDay } from './days.js';
import { timestampFor } from './time.js';

const DAY = '2026-03-01';
const log = (level, labelId, time = '12:00') => ({
  at: timestampFor(DAY, time),
  level,
  labelId,
});
const summarize = (...painEntries) => summarizeDay({ painEntries, periods: [] }, DAY);

test('a day averages what was logged and remembers the worst', () => {
  const day = summarize(log(2, 'back', '20:00'), log(9, 'back', '08:00'), log(4, 'back'));
  assert.equal(day.average.level, 5);
  assert.equal(day.worst.level, 9);
  assert.deepEqual(
    day.levels.map((l) => l.level),
    [9, 4, 2],
  );
});

test('a mild second problem doesn’t make a bad day look better', () => {
  const day = summarize(log(8, 'back'), log(1, 'headache'));
  assert.deepEqual(day.average, { labelId: 'back', level: 8 });
});

test('no pain counts toward every label', () => {
  assert.equal(summarize(log(6, 'back'), log(0, null)).average.level, 3);
  assert.equal(summarize(log(0, null)).average.level, 0);
  assert.equal(summarize().average, null);
});

test('days filled in from memory only count when nothing was logged', () => {
  const periods = [{ start: DAY, end: DAY, low: 2, high: 4, labelId: 'back' }];
  assert.equal(summarizeDay({ painEntries: [], periods }, DAY).average.level, 3);
  assert.equal(
    summarizeDay({ painEntries: [log(7, 'back')], periods }, DAY).average.level,
    7,
  );
});

test('the day before crosses months', () => {
  assert.equal(previousDay('2026-03-01'), '2026-02-28');
});
