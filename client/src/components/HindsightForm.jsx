import { useState } from 'react';
import { useDayEvents } from '@/hooks/useDayEvents';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { countDays, formatDays } from '@/lib/periods';
import { timestampFor } from '@/lib/time';
import EventToggle from './EventToggle';
import PainForm from './PainForm';
import PeriodForm from './PeriodForm';

const STARTING_LEVEL = 5;

// Fills in the picked days. `runs` groups them into unbroken stretches. One day becomes an
// ordinary entry with a time, and otherwise each stretch becomes a period.
export default function HindsightForm({ runs, onClose }) {
  const { dispatch, now, notify } = useTracker();
  const { activeLabels } = useLabels();
  const blank = { labelId: activeLabels[0]?.id ?? null, note: '' };
  const events = useDayEvents(runs);
  const [pickedEvents, setPickedEvents] = useState(null);
  const dayCount = runs.reduce((sum, run) => sum + countDays(run.start, run.end), 0);
  const [{ start }] = runs;

  function addEntry(entry) {
    dispatch({ type: 'painAdded', entry: { ...entry, id: crypto.randomUUID() } });
    notify('Entry added');
    onClose();
  }

  function addPeriods(period) {
    for (const run of runs)
      dispatch({
        type: 'periodAdded',
        period: { ...period, ...run, id: crypto.randomUUID() },
      });
    if (pickedEvents) events.save(pickedEvents);
    notify(`${dayCount} days filled in`);
    onClose();
  }

  return (
    <section>
      <h2>
        {runs.map((run) => formatDays(run.start, run.end)).join(', ')}
        {dayCount > 1 && ` (${dayCount} days)`}
      </h2>
      {dayCount === 1 ? (
        <PainForm
          key={start}
          entry={{
            ...blank,
            level: STARTING_LEVEL,
            at: Math.min(timestampFor(start, '12:00'), now),
          }}
          onSubmit={addEntry}
          onCancel={onClose}
        />
      ) : (
        <PeriodForm
          period={{ ...blank, low: STARTING_LEVEL, high: STARTING_LEVEL }}
          footer={
            <EventToggle
              value={pickedEvents ?? events.names}
              locked={events.locked}
              onChange={setPickedEvents}
            />
          }
          onSubmit={addPeriods}
          onCancel={onClose}
        />
      )}
    </section>
  );
}
