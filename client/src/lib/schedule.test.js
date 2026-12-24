import { checkInTimes, DEFAULT_CHECK_IN, dueCheckIns } from './checkIns.js';
import { countDays, daysInMonths, periodsOn } from './periods.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelShade, readableInk, severityShade } from './color.js';
import { reducer } from './reducer.js';
import {
  CAPTION_SETS,
  captionsFor,
  describeLevel,
  MAX_LEVEL,
  roundLevel,
} from './severity.js';
import { createDose, remindersForDay } from './schedule.js';
import { timestampFor } from './time.js';

const DAY = '2026-03-10';
const medicine = {
  id: 'm1',
  name: 'Magnesium',
  dosage: '200 mg',
  reason: '',
  kind: 'scheduled',
  times: ['08:00', '21:00'],
  days: [2],
  checkInMinutes: 60,
  createdAt: 0,
};
const state = { medicines: [medicine], doses: [], snoozed: {} };
const noon = timestampFor(DAY, '12:00');
const statuses = (s, now = noon) => remindersForDay(s, DAY, now).map((r) => r.status);

test('past times are due and later ones are upcoming', () => {
  assert.deepEqual(statuses(state), ['due', 'upcoming']);
});

test('snoozing hides a reminder until the snooze ends', () => {
  const snoozed = { ...state, snoozed: { [`m1|${DAY}|08:00`]: noon + 1 } };
  assert.equal(statuses(snoozed)[0], 'upcoming');
  assert.equal(statuses(snoozed, noon + 1)[0], 'due');
});

test('times before the medicine was added are ignored', () => {
  assert.deepEqual(
    statuses({ ...state, medicines: [{ ...medicine, createdAt: noon }] }),
    ['upcoming'],
  );
});

test('skipped doses never ask for a check-in', () => {
  assert.equal(
    createDose(medicine, { takenAt: noon, status: 'skipped' }).nextCheckInAt,
    null,
  );
});

test('deleting a label in use archives it, an unused one is removed', () => {
  const before = {
    labels: [{ id: 'a' }, { id: 'b' }],
    painEntries: [],
    periods: [{ labelId: 'a' }],
  };
  const afterA = reducer(before, { type: 'labelDeleted', id: 'a' });
  assert.equal(afterA.labels[0].archived, true);
  assert.equal(reducer(before, { type: 'labelDeleted', id: 'b' }).labels.length, 1);
});

test('shades hit the label color at 6 and flip to white ink when dark', () => {
  assert.equal(severityShade('#e0457b', 6), '#e0457b');
  assert.equal(readableInk(severityShade('#e0457b', 0)), '#16181d');
  assert.equal(readableInk(severityShade('#e0457b', 10)), '#ffffff');
});

test('levels land on the nearest step', () => {
  assert.deepEqual(
    [6.2, 6.3, 6.74, 9.9].map((n) => roundLevel(n, 0.5)),
    [6, 6.5, 6.5, 10],
  );
  assert.equal(roundLevel(6.6, 1), 7);
});

test('every level has a description and the bands break at 5 and 7', () => {
  for (const { captions } of Object.values(CAPTION_SETS)) {
    assert.equal(captions.length, MAX_LEVEL + 1);
  }
  assert.deepEqual([0, 4.5, 5, 6.5, 7].map(describeLevel), [
    'No pain',
    'Mild',
    'Moderate',
    'Moderate',
    'Severe',
  ]);
});

test('whole months cover every day and stop at today', () => {
  assert.deepEqual(daysInMonths('2026-01', '2026-02', '2026-12-22'), {
    start: '2026-01-01',
    end: '2026-02-28',
  });
  assert.equal(daysInMonths('2026-12', '2026-12', '2026-12-22').end, '2026-12-22');
});

test('periods include both ends and survive a clock change', () => {
  const period = { start: '2026-03-05', end: '2026-03-12' };
  assert.deepEqual(
    ['2026-03-04', '2026-03-05', '2026-03-12', '2026-03-13'].map(
      (d) => periodsOn([period], d).length,
    ),
    [0, 1, 1, 0],
  );
  assert.equal(countDays(period.start, period.end), 8);
});

test('rewritten captions replace only their own level', () => {
  const captions = captionsFor({
    captionSet: 'medicine',
    levelCaptions: { medicine: { 7: 'Heating pad and bed' }, function: { 6: 'Unused' } },
  });
  assert.equal(captions[7], 'Heating pad and bed');
  assert.equal(captions[6], CAPTION_SETS.medicine.captions[6]);
});

test('an interval check-in fills the hours between its two ends', () => {
  assert.deepEqual(
    checkInTimes({ ...DEFAULT_CHECK_IN, mode: 'interval', everyHours: 4 }),
    ['09:00', '13:00', '17:00', '21:00'],
  );
});

test('only the latest missed check-in is asked, until it is answered or skipped', () => {
  const label = {
    id: 'k',
    checkIn: {
      ...DEFAULT_CHECK_IN,
      enabled: true,
      times: ['08:00', '11:00', '15:00'],
      since: 0,
    },
  };
  const base = { labels: [label], painEntries: [], checkInStatus: {} };
  const eleven = timestampFor(DAY, '11:00');
  const due = (changes) =>
    dueCheckIns({ ...base, ...changes }, noon).map((d) => d.askedAt);
  assert.deepEqual(due({}), [eleven]);
  assert.deepEqual(due({ painEntries: [{ labelId: 'other', at: noon }] }), [eleven]);
  assert.deepEqual(due({ painEntries: [{ labelId: 'k', at: eleven }] }), []);
  assert.deepEqual(due({ checkInStatus: { k: { skipped: eleven } } }), []);
});

test('check-ins after a dose stop at the limit', () => {
  const dose = { id: 'd', checkInMinutes: 60, checkIns: [] };
  const answer = (checkInLimit, ownLimit) =>
    reducer(
      { settings: { checkInLimit }, doses: [{ ...dose, checkInLimit: ownLimit }] },
      { type: 'checkInAnswered', id: 'd', feeling: 'Same', at: noon },
    ).doses[0].nextCheckInAt;
  assert.equal(answer(1), null);
  assert.equal(answer(0), noon + 3_600_000);
  // A medicine's own limit wins.
  assert.equal(answer(0, 1), null);
});

test('levels run from green through yellow to red', () => {
  assert.equal(levelShade(0), '#4fae6a');
  assert.equal(levelShade(5), '#f5cf47');
  assert.equal(levelShade(10), '#b3261e');
});
