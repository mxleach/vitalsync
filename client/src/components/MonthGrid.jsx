import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { readableInk, severityShade } from '@/lib/color';
import { approximateLevel, averageLevel, periodsOn } from '@/lib/periods';
import { dayKey, timestampFor, WEEKDAYS } from '@/lib/time';

const MAX_DOTS = 4;
const highest = (list, levelOf) =>
  list.reduce((top, item) => (!top || levelOf(item) > levelOf(top) ? item : top), null);

// Stripes mark a level filled in from memory.
const striped = (shade) =>
  `repeating-linear-gradient(135deg, ${shade} 0 5px, color-mix(in srgb, ${shade} 84%, white) 5px 10px)`;

function Day({ day, isPicked, isFuture, onSelect }) {
  const { state, now } = useTracker();
  const { labelFor } = useLabels();
  const logged = highest(
    state.painEntries.filter((e) => dayKey(e.at) === day),
    (e) => e.level,
  );
  const recalled = highest(periodsOn(state.periods, day), averageLevel);
  const doseCount = state.doses.filter(
    (d) => dayKey(d.takenAt) === day && d.status === 'taken',
  ).length;

  const shown = logged ?? recalled;
  const text = logged ? logged.level : recalled && approximateLevel(recalled);
  const shade =
    shown &&
    severityShade(
      labelFor(shown.labelId).color,
      logged ? logged.level : averageLevel(recalled),
    );
  const summary = [
    new Date(timestampFor(day, '12:00')).toLocaleDateString([], {
      month: 'long',
      day: 'numeric',
    }),
    shown &&
      `${labelFor(shown.labelId).name} ${logged ? `${text} of 10` : `about ${averageLevel(recalled)} of 10, from memory`}`,
    doseCount > 0 && `${doseCount} taken`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <button
      className="day"
      data-key={day}
      data-today={day === dayKey(now) || undefined}
      aria-label={summary}
      aria-pressed={isPicked}
      aria-disabled={isFuture || undefined}
      style={
        shown && {
          background: logged ? shade : striped(shade),
          color: readableInk(shade),
        }
      }
      onClick={onSelect && (() => onSelect(day))}
    >
      <span>{Number(day.slice(-2))}</span>
      {shown && <strong>{text}</strong>}
      <span className="dots">
        {Array.from({ length: Math.min(doseCount, MAX_DOTS) }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    </button>
  );
}

export default function MonthGrid({ month, picked, selecting, gridProps, onSelect }) {
  const { now } = useTracker();
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: dayCount }, (_, i) =>
    dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1)),
  );

  return (
    <div className="month" data-selecting={selecting || undefined} {...gridProps}>
      {WEEKDAYS.map((name) => (
        <span key={name}>{name}</span>
      ))}
      {days.map((day, index) => (
        <div
          key={day}
          style={index === 0 ? { gridColumnStart: month.getDay() + 1 } : undefined}
        >
          <Day
            day={day}
            isPicked={Boolean(picked) && picked.start <= day && day <= picked.end}
            isFuture={selecting && day > dayKey(now)}
            onSelect={onSelect}
          />
        </div>
      ))}
    </div>
  );
}
