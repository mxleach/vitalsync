import { dayKey, formatTime, timestampFor, WEEKDAYS } from './time.js';

export const DEFAULT_CHECK_IN = {
  enabled: false,
  mode: 'times',
  times: ['09:00', '20:00'],
  everyHours: 3,
  from: '09:00',
  until: '21:00',
  days: [0, 1, 2, 3, 4, 5, 6],
};

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function checkInTimes({ mode, times, everyHours, from, until }) {
  if (mode === 'times') return [...times].sort();
  const result = [];
  for (let t = toMinutes(from); t <= toMinutes(until); t += everyHours * 60)
    result.push(toTime(t));
  return result;
}

// Only the latest time today counts, so missed check-ins never pile up. Logging the
// label by any route after that time answers it.
export function dueCheckIns({ labels, painEntries, checkInStatus }, now) {
  const today = dayKey(now);
  const weekday = new Date(now).getDay();

  return labels.flatMap((label) => {
    const { checkIn } = label;
    if (label.archived || !checkIn?.enabled || !checkIn.days.includes(weekday)) return [];

    const askedAt = checkInTimes(checkIn)
      .map((time) => timestampFor(today, time))
      .filter((at) => at <= now && at >= checkIn.since)
      .at(-1);
    if (!askedAt) return [];

    const { skipped = 0, snoozedUntil = 0 } = checkInStatus[label.id] ?? {};
    const answered = painEntries.some((e) => e.labelId === label.id && e.at >= askedAt);
    return answered || skipped >= askedAt || snoozedUntil > now
      ? []
      : [{ label, askedAt }];
  });
}

export function describeDays(days) {
  return days.length === 7
    ? 'every day'
    : [...days]
        .sort()
        .map((d) => WEEKDAYS[d])
        .join(' ');
}

export function describeCheckIn(checkIn) {
  if (!checkIn?.enabled) return 'Off';
  const clock = (time) => formatTime(timestampFor('2000-01-01', time));
  const when =
    checkIn.mode === 'times'
      ? checkInTimes(checkIn).map(clock).join(', ')
      : `Every ${checkIn.everyHours === 1 ? 'hour' : `${checkIn.everyHours} hours`}, ${clock(checkIn.from)} to ${clock(checkIn.until)}`;
  return `${when}, ${describeDays(checkIn.days)}`;
}
