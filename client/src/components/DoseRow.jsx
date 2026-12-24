import { useState } from 'react';
import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { dateTimeInputValue, formatTime, MINUTE, timestampFor } from '@/lib/time';
import { Field } from './Field';
import Credits from './Credits';

function DoseEditForm({ dose, onDone }) {
  const { canDelete } = useCredits();
  const { dispatch, now, notify } = useTracker();
  const [form, setForm] = useState({
    takenAt: dateTimeInputValue(dose.takenAt),
    dosage: dose.dosage,
    reason: dose.reason,
    note: dose.note ?? '',
  });
  const change = (changes) => setForm({ ...form, ...changes });
  const wasTaken = dose.status === 'taken';

  function submit(e) {
    e.preventDefault();
    const takenAt = new Date(form.takenAt).getTime();
    const changes = {
      takenAt,
      dosage: form.dosage.trim(),
      reason: form.reason.trim(),
      note: form.note.trim(),
    };
    // The first check-in counts from when it was taken, so it moves too.
    if (dose.nextCheckInAt && dose.checkIns.length === 0)
      changes.nextCheckInAt = takenAt + dose.checkInMinutes * MINUTE;
    dispatch({ type: 'doseChanged', id: dose.id, changes });
    notify('Entry updated');
    onDone();
  }

  return (
    <form className="inset" onSubmit={submit}>
      {wasTaken && (
        <>
          <Field label="Taken at">
            <input
              id={`dose-at-${dose.id}`}
              type="datetime-local"
              required
              max={dateTimeInputValue(now)}
              value={form.takenAt}
              onChange={(e) => change({ takenAt: e.target.value })}
            />
          </Field>
          <div className="field-grid">
            <Field label="Dose">
              <input
                id={`dose-dosage-${dose.id}`}
                required
                value={form.dosage}
                onChange={(e) => change({ dosage: e.target.value })}
              />
            </Field>
            <Field label="What for">
              <input
                id={`dose-reason-${dose.id}`}
                value={form.reason}
                onChange={(e) => change({ reason: e.target.value })}
              />
            </Field>
          </div>
        </>
      )}
      <Field label="Note">
        <textarea
          id={`dose-note-${dose.id}`}
          rows="2"
          value={form.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </Field>
      <div className="actions">
        <button className="button primary">Save</button>
        <button type="button" className="button" onClick={onDone}>
          Cancel
        </button>
        {canDelete(dose) && (
          <button
            type="button"
            className="text-button"
            onClick={() => dispatch({ type: 'doseDeleted', id: dose.id })}
          >
            Delete entry
          </button>
        )}
      </div>
    </form>
  );
}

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
