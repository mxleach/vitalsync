import { useState } from 'react';
import { useDayEvents } from '@/hooks/useDayEvents';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { countDays, formatDays } from '@/lib/periods';
import { timestampFor } from '@/lib/time';
import EventPicker from './EventPicker';
import PainForm from './PainForm';
import PeriodForm from './PeriodForm';

const STARTING_LEVEL = 5;

// One day becomes an ordinary entry with a time. Several become a period.
export default function HindsightForm({ start, end, onClose }) {
  const { dispatch, now, notify } = useTracker();
  const { activeLabels } = useLabels();
  const blank = { labelId: activeLabels[0]?.id ?? null, note: '' };
  const rangeEvents = useDayEvents(start, end);
  const [pickedEvents, setPickedEvents] = useState(null);
  const dayCount = countDays(start, end);

  function addEntry(entry) {
    dispatch({ type: 'painAdded', entry: { ...entry, id: crypto.randomUUID() } });
    notify('Entry added');
    onClose();
  }

  function addPeriod(period) {
    dispatch({
      type: 'periodAdded',
      period: { ...period, id: crypto.randomUUID(), start, end },
    });
    if (pickedEvents) rangeEvents.save(pickedEvents);
    notify(`${dayCount} days filled in`);
    onClose();
  }

  return (
    <section>
      <h2>
        {formatDays(start, end)}
        {dayCount > 1 && `, ${dayCount} days`}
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
            <>
              <h3>Special event on all these days?</h3>
              <EventPicker
                value={pickedEvents ?? rangeEvents.names}
                locked={rangeEvents.locked}
                onChange={setPickedEvents}
              />
            </>
          }
          onSubmit={addPeriod}
          onCancel={onClose}
        />
      )}
    </section>
  );
}
