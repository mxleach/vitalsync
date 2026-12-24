import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { formatTime, timestampFor } from '@/lib/time';
import Credits from './Credits';
import DoseEditForm from './DoseEditForm';

export default function DoseRow({ dose }) {
  const { isReadOnly } = useTracker();
  const [editing, setEditing] = useState(false);
  const details = [
    dose.status === 'taken' ? `Taken ${formatTime(dose.takenAt)}` : 'Skipped',
    dose.slot
      ? `scheduled ${formatTime(timestampFor(...dose.slot.split('|')))}`
      : 'as needed',
    dose.reason,
  ].filter(Boolean);

  return (
    <li>
      <div className="row">
        <div>
          <strong>{dose.name}</strong> {dose.dosage}
          <small>{details.join(', ')}</small>
          {dose.checkIns.length > 0 && (
            <small>
              {dose.checkIns.map((c) => `${c.feeling} at ${formatTime(c.at)}`).join(', ')}
            </small>
          )}
          {dose.note && <p className="note">{dose.note}</p>}
          <Credits entry={dose} />
        </div>
        {!isReadOnly && (
          <button className="text-button" onClick={() => setEditing(!editing)}>
            {editing ? 'Close' : 'Edit'}
          </button>
        )}
      </div>
      {editing && <DoseEditForm dose={dose} onDone={() => setEditing(false)} />}
    </li>
  );
}
