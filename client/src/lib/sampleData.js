import { DEFAULT_SETTINGS } from './settings.js';
import { dayKey, MINUTE, timestampFor } from './time.js';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

function daysAgo(count, time) {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return timestampFor(dayKey(date), time);
}

export const emptyState = () => ({
  labels: [
    { id: 'kidney', name: 'Kidney pain', color: '#e0457b' },
    { id: 'gluten', name: 'Gluten', color: '#2f9e5b' },
    { id: 'headache', name: 'Headache', color: '#3f6fd8' },
    { id: 'fatigue', name: 'Fatigue', color: '#e0a21b' },
  ],
  medicines: [],
  doses: [],
  painEntries: [],
  periods: [],
  snoozed: {},
  checkInStatus: {},
  settings: DEFAULT_SETTINGS,
  isSample: false,
});

export function sampleState() {
  const now = Date.now();
  const createdAt = daysAgo(12, '00:00');
  const pain = (at, level, labelId, note = '') => ({
    id: crypto.randomUUID(),
    at,
    level,
    labelId,
    note,
  });
  const vitaminD = {
    id: 'vitamin-d',
    name: 'Vitamin D',
    dosage: '1000 IU',
    reason: 'Daily supplement',
    kind: 'scheduled',
    times: ['08:00'],
    days: EVERY_DAY,
    checkInMinutes: 0,
    minHoursBetween: 0,
    createdAt,
  };
  const magnesium = {
    ...vitaminD,
    id: 'magnesium',
    name: 'Magnesium',
    dosage: '200 mg',
    reason: 'Sleep',
    times: ['21:00'],
  };
  const acetaminophen = {
    ...vitaminD,
    id: 'acetaminophen',
    name: 'Acetaminophen',
    dosage: '500 mg',
    reason: '',
    kind: 'asNeeded',
    times: [],
    days: [],
    checkInMinutes: 60,
  };
  const dose = (medicine, takenAt, extra) => ({
    id: crypto.randomUUID(),
    medicineId: medicine.id,
    name: medicine.name,
    dosage: medicine.dosage,
    reason: medicine.reason,
    takenAt,
    slot: null,
    status: 'taken',
    checkInMinutes: medicine.checkInMinutes,
    checkIns: [],
    nextCheckInAt: null,
    ...extra,
  });

  return {
    ...emptyState(),
    isSample: true,
    medicines: [vitaminD, magnesium, acetaminophen],
    doses: [
      ...[1, 2, 3, 5, 6, 8, 9].map((n) =>
        dose(vitaminD, daysAgo(n, '08:06'), {
          slot: `${dayKey(daysAgo(n, '08:00'))}|08:00`,
        }),
      ),
      dose(acetaminophen, now - 65 * MINUTE, {
        reason: 'Kidney pain',
        nextCheckInAt: now - 5 * MINUTE,
      }),
    ],
    periods: [
      {
        id: crypto.randomUUID(),
        start: dayKey(daysAgo(20, '12:00')),
        end: dayKey(daysAgo(15, '12:00')),
        low: 3,
        high: 6,
        labelId: 'gluten',
        note: 'Traveling, ate out a lot',
        helped: 'Plain rice, early nights',
        worsened: 'Restaurant food',
      },
    ],
    painEntries: [
      pain(now - 70 * MINUTE, 6, 'kidney', 'Dull ache, left side'),
      pain(daysAgo(2, '19:30'), 4, 'gluten', 'After dinner'),
      pain(daysAgo(4, '14:00'), 9, 'kidney'),
      pain(daysAgo(5, '09:20'), 7, 'kidney'),
      pain(daysAgo(6, '10:00'), 3, 'headache'),
      pain(daysAgo(8, '20:15'), 7, 'gluten'),
      pain(daysAgo(9, '16:40'), 2, 'fatigue'),
      pain(daysAgo(11, '12:00'), 5, 'fatigue'),
    ],
  };
}
