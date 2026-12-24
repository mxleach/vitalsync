import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { previousDay, summarizeDay } from '@/lib/days';
import { dayKey, timestampFor } from '@/lib/time';
import AddDoseForm from './AddDoseForm';
import DoseRow from './DoseRow';
import PainForm from './PainForm';
import PainRow from './PainRow';
import PeriodRow from './PeriodRow';

const STARTING_LEVEL = 5;

function describeDay(today, yesterday) {
  if (!today.average) return '';
  const parts = [];
  if (today.levels.length > 1)
    parts.push(`Average ${today.average.level}, worst ${today.worst.level}.`);
  if (yesterday.average) {
    const change = today.average.level - yesterday.average.level;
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
  const [adding, setAdding] = useState(null);
  const summary = summarizeDay(state, day, only);
  const { entries, recalled } = summary;
  const comparison = describeDay(summary, summarizeDay(state, previousDay(day), only));
  const doses = state.doses
    .filter((d) => dayKey(d.takenAt) === day)
    .sort((a, b) => a.takenAt - b.takenAt);
  const isEmpty = entries.length + recalled.length + doses.length === 0;
  const startAt = day === dayKey(now) ? now : timestampFor(day, '12:00');
  const close = () => setAdding(null);

  function addPain(entry) {
    dispatch({ type: 'painAdded', entry: { ...entry, id: crypto.randomUUID() } });
    notify('Entry added');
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
      {!isReadOnly && !adding && day <= dayKey(now) && (
        <div className="actions">
          <button className="button" onClick={() => setAdding('pain')}>
            Add pain
          </button>
          <button className="button" onClick={() => setAdding('dose')}>
            Add medicine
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
    </section>
  );
}
