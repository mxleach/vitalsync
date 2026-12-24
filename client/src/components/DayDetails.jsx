import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { dayRating, previousDay, summarizeDay } from '@/lib/days';
import { eventsCovering } from '@/lib/events';
import { dayKey, timestampFor } from '@/lib/time';
import AddDoseForm from './AddDoseForm';
import DoseRow from './DoseRow';
import EventForm from './EventForm';
import EventRow from './EventRow';
import PainForm from './PainForm';
import PainRow from './PainRow';
import PeriodRow from './PeriodRow';

const STARTING_LEVEL = 5;

function describeDay(today, yesterday, settings) {
  const rating = dayRating(today, settings);
  const before = dayRating(yesterday, settings);
  if (!rating) return '';
  const parts = [];
  const lowest = Math.min(...today.levels.map((l) => l.level));
  if (lowest < today.worst.level)
    parts.push(`Between ${lowest} and ${today.worst.level}, rated ${rating.level}.`);
  if (before) {
    const change = rating.level - before.level;
    parts.push(
      change === 0
        ? 'Same as the day before.'
        : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} from the day before.`,
    );
  }
  return parts.join(' ');
}

export default function DayDetails({ day, only }) {
  const { state, dispatch, now, notify, isReadOnly } = useTracker();
  const { activeLabels } = useLabels();
  // Tapping an empty day that's over goes straight to filling it in.
  const [adding, setAdding] = useState(() => {
    const { levels } = summarizeDay(state, day);
    const isBlank =
      levels.length === 0 &&
      eventsCovering(state.events, day).length === 0 &&
      !state.doses.some((d) => dayKey(d.takenAt) === day);
    return isBlank && !isReadOnly && day < dayKey(now) ? 'pain' : null;
  });
  const summary = summarizeDay(state, day, only);
  const { entries, recalled } = summary;
  const comparison = describeDay(
    summary,
    summarizeDay(state, previousDay(day), only),
    state.settings,
  );
  const events = eventsCovering(state.events, day);
  const isPastOrToday = day <= dayKey(now);
  const doses = state.doses
    .filter((d) => dayKey(d.takenAt) === day)
    .sort((a, b) => a.takenAt - b.takenAt);
  const isEmpty = entries.length + recalled.length + doses.length + events.length === 0;
  const startAt = day === dayKey(now) ? now : timestampFor(day, '12:00');
  const close = () => setAdding(null);

  function addPain(entry) {
    dispatch({ type: 'painAdded', entry: { ...entry, id: crypto.randomUUID() } });
    notify('Entry added');
    close();
  }

  function addEvent(event) {
    dispatch({ type: 'eventAdded', event: { ...event, id: crypto.randomUUID() } });
    notify('Event added');
    close();
  }

  return (
    <section>
      <h2>
        {new Date(timestampFor(day, '12:00')).toLocaleDateString([], {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })}
      </h2>
      {isEmpty && <p className="muted">Nothing logged.</p>}
      {comparison && <p className="muted">{comparison}</p>}
      <ul>
        {events.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
        {entries.map((entry) => (
          <PainRow key={entry.id} entry={entry} />
        ))}
        {recalled.map((period) => (
          <PeriodRow key={period.id} period={period} />
        ))}
        {doses.map((dose) => (
          <DoseRow key={dose.id} dose={dose} />
        ))}
      </ul>
      {!isReadOnly && !adding && (
        <div className="actions">
          {isPastOrToday && (
            <>
              <button className="button" onClick={() => setAdding('pain')}>
                Add pain
              </button>
              <button className="button" onClick={() => setAdding('dose')}>
                Add medicine
              </button>
            </>
          )}
          <button className="button" onClick={() => setAdding('event')}>
            Add event
          </button>
        </div>
      )}
      {adding === 'pain' && (
        <PainForm
          entry={{
            level: STARTING_LEVEL,
            labelId: only ?? activeLabels[0]?.id ?? null,
            note: '',
            at: startAt,
          }}
          onSubmit={addPain}
          onCancel={close}
        />
      )}
      {adding === 'dose' && <AddDoseForm startAt={startAt} onDone={close} />}
      {adding === 'event' && (
        <EventForm
          event={{ name: '', start: day, end: day, note: '' }}
          onSubmit={addEvent}
          onCancel={close}
        />
      )}
    </section>
  );
}
