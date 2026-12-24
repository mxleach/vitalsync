import { averageLevel, periodsOn } from './periods.js';
import { isPainFree, roundLevel } from './severity.js';
import { dayKey } from './time.js';

const mean = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

export function previousDay(day) {
  const [year, month, date] = day.split('-').map(Number);
  return dayKey(new Date(year, month - 1, date - 1));
}

// How much a day's worst level counts over its average: not at all at 4, fully from 9 up.
// A 1 in the morning doesn't soften a 10 that night.
const pullOfWorst = (worst) => Math.min(1, Math.max(0, (worst - 4) / 5));

function rate(levels) {
  const average = mean(levels);
  const worst = Math.max(...levels);
  return average + (worst - average) * pullOfWorst(worst);
}

// Rates each label on its own and goes by the worst one, so a mild headache can't make a
// day of bad back pain look better.
function rateDay(levels) {
  const labelIds = new Set(levels.filter((l) => !l.isFree).map((l) => l.labelId));
  if (labelIds.size === 0) return { level: 0, labelId: null };
  return [...labelIds]
    .map((labelId) => ({
      labelId,
      // "No pain" covers every label.
      level: rate(
        levels.filter((l) => l.isFree || l.labelId === labelId).map((l) => l.level),
      ),
    }))
    .reduce((top, next) => (next.level > top.level ? next : top));
}

// Everything known about one day's pain. `only` limits it to one label.
export function summarizeDay({ painEntries, periods }, day, only = null) {
  const isShown = (entry) => !only || entry.labelId === only || isPainFree(entry);
  const entries = painEntries
    .filter((e) => dayKey(e.at) === day && isShown(e))
    .sort((a, b) => a.at - b.at);
  const recalled = periodsOn(periods, day).filter(isShown);
  // What was logged at the time beats what was filled in later.
  const levels = entries.length
    ? entries.map((e) => ({ ...e, isFree: isPainFree(e) }))
    : recalled.map((p) => ({ labelId: p.labelId, level: averageLevel(p) }));
  if (levels.length === 0)
    return { entries, recalled, levels, overall: null, worst: null };

  const overall = rateDay(levels);
  return {
    entries,
    recalled,
    levels,
    overall: { ...overall, level: roundLevel(overall.level, 0.5) },
    worst: levels.reduce((top, next) => (next.level > top.level ? next : top)),
  };
}

export const dayRating = ({ overall, worst }, { dayLevel }) =>
  dayLevel === 'worst' ? worst : overall;
