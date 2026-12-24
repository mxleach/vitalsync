import { roundLevel } from './severity.js';
import { dayKey, timestampFor } from './time.js';

// A period is a remembered stretch of days: { start, end, low, high }. Days are
// 'YYYY-MM-DD' strings, so they compare in date order. An average has low === high.
const DAY_MS = 86_400_000;
const noon = (day) => timestampFor(day, '12:00');

export const averageLevel = ({ low, high }) => (low + high) / 2;
export const approximateLevel = (period) => roundLevel(averageLevel(period), 0.5);
export const formatLevels = ({ low, high }) =>
  low === high ? `~${low}` : `${low}–${high}`;

export const periodsOn = (periods, day) =>
  periods.filter((p) => p.start <= day && day <= p.end);

// Rounded because a day is 23 or 25 hours long when the clocks change.
export const countDays = (start, end) =>
  Math.round((noon(end) - noon(start)) / DAY_MS) + 1;

export function formatDays(start, end) {
  const thisYear = String(new Date().getFullYear());
  const showYear = !start.startsWith(thisYear) || !end.startsWith(thisYear);
  const format = new Intl.DateTimeFormat([], {
    month: 'short',
    day: 'numeric',
    ...(showYear && { year: 'numeric' }),
  });
  return format.formatRange(noon(start), noon(end));
}

// Turns 'YYYY-MM' months into days, stopping at today.
export function daysInMonths(startMonth, endMonth, today) {
  const [year, month] = endMonth.split('-').map(Number);
  const lastDay = dayKey(new Date(year, month, 0));
  return { start: `${startMonth}-01`, end: lastDay < today ? lastDay : today };
}
