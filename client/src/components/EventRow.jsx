import { useState } from 'react';
import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { formatDays } from '@/lib/periods';
import Credits from './Credits';
import EventForm from './EventForm';

export default function EventRow({ event }) {
  const { dispatch, notify, isReadOnly } = useTracker();
  const { canDelete } = useCredits();
  const [editing, setEditing] = useState(false);

  function save(changes) {
    dispatch({ type: 'eventChanged', id: event.id, changes });
    notify('Event updated');
    setEditing(false);
  }

  return (
    <li>
      <div className="row">
        <span className="event-star" aria-hidden="true">
          ★
        </span>
        <div>
          <strong>{event.name}</strong>
          {event.start !== event.end && (
            <small>{formatDays(event.start, event.end)}</small>
          )}
          {event.note && <p className="note">{event.note}</p>}
          <Credits entry={event} />
        </div>
        {!isReadOnly && (
          <button className="text-button" onClick={() => setEditing(!editing)}>
            {editing ? 'Close' : 'Edit'}
          </button>
        )}
      </div>
      {editing && (
        <EventForm
          event={event}
          onSubmit={save}
          onCancel={() => setEditing(false)}
          onDelete={
            canDelete(event)
              ? () => dispatch({ type: 'eventDeleted', id: event.id })
              : undefined
          }
        />
      )}
    </li>
  );
}
