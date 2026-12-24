import { useAuth } from '@/hooks/useAuth';
import { useLabels } from '@/hooks/useLabels';
import { useShade } from '@/hooks/useShade';
import { useTracker } from '@/hooks/useTracker';
import { readableInk } from '@/lib/color';
import { dayRating, summarizeDay } from '@/lib/days';
import { eventsCovering } from '@/lib/events';
import { dayKey, timestampFor, WEEKDAYS } from '@/lib/time';

const MAX_DOTS = 3;

// Stripes mark a level filled in from memory.
const striped = (shade) =>
  `repeating-linear-gradient(135deg, ${shade} 0 5px, color-mix(in srgb, ${shade} 84%, white) 5px 10px)`;

function Day({ day, only, isPicked, isFuture, onSelect }) {
  const { user } = useAuth();
  const { state, now, isShared } = useTracker();
  const { labelFor } = useLabels();
  const { shadeFor } = useShade();
  const rated = summarizeDay(state, day, only);
  const { entries, recalled, levels, worst } = rated;
  const shown = dayRating(rated, state.settings);
  const events = eventsCovering(state.events, day);
  const shade = shown && shadeFor(labelFor(shown.labelId).color, shown.level);
  // Any hindsight on the day shows, even next to something logged at the time.
  const isRecalled = entries.length === 0 || entries.some((e) => e.fromMemory);
  const doses = state.doses.filter((d) => dayKey(d.takenAt) === day);
  const tookMedicine = doses.some((d) => d.status === 'taken');
  const helper = [...entries, ...recalled, ...doses, ...events]
    .flatMap((e) => [e.editedBy, e.addedBy])
    .find((credit) => credit && (isShared || credit.id !== user?.id));
  const labels = [...new Set([...entries, ...recalled].map((e) => e.labelId))]
    .filter(Boolean)
    .map(labelFor);
  const summary = [
    new Date(timestampFor(day, '12:00')).toLocaleDateString([], {
      month: 'long',
      day: 'numeric',
    }),
    shown && `${shown.level} of 10${isRecalled ? ', some or all from memory' : ''}`,
    levels.length > 1 && `worst ${worst.level}`,
    ...labels.map((l) => l.name),
    ...events.map((e) => e.name),
    tookMedicine && 'medicine taken',
    helper && `changed by ${helper.name}`,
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
          background: isRecalled ? striped(shade) : shade,
          color: readableInk(shade),
        }
      }
      onClick={onSelect && (() => onSelect(day))}
    >
      <span>
        {Number(day.slice(-2))}
        {events.length > 0 && <b className="star">★</b>}
      </span>
      {shown && <strong>{shown.level}</strong>}
      <span className="dots">
        {labels.slice(0, MAX_DOTS).map((l) => (
          <i key={l.id} style={{ background: l.color }} />
        ))}
        {tookMedicine && <i className="pill" />}
      </span>
      {helper && <span className="helper">{helper.name[0].toUpperCase()}</span>}
      {entries.length > 1 && (
        <span className="day-strip">
          {entries.map((e) => (
            <i
              key={e.id}
              style={{ background: shadeFor(labelFor(e.labelId).color, e.level) }}
            />
          ))}
        </span>
      )}
    </button>
  );
}

export default function MonthGrid({
  month,
  only,
  picked,
  selecting,
  gridProps,
  onSelect,
}) {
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
            only={only}
            isPicked={Boolean(picked) && picked.start <= day && day <= picked.end}
            isFuture={selecting && day > dayKey(now)}
            onSelect={onSelect}
          />
        </div>
      ))}
    </div>
  );
}
