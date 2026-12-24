import { useState } from 'react';
import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { dateTimeInputValue, MINUTE } from '@/lib/time';
import { Field } from './Field';

export default function DoseEditForm({ dose, onDone }) {
  const { canDelete } = useCredits();
  const { dispatch, now, notify } = useTracker();
  const [form, setForm] = useState({
    name: dose.name,
    status: dose.status,
    takenAt: dateTimeInputValue(dose.takenAt),
    dosage: dose.dosage,
    reason: dose.reason,
    note: dose.note ?? '',
  });
  const change = (changes) => setForm({ ...form, ...changes });
  const wasTaken = form.status === 'taken';

  function submit(e) {
    e.preventDefault();
    const takenAt = new Date(form.takenAt).getTime();
    const changes = {
      name: form.name.trim(),
      status: form.status,
      takenAt,
      dosage: form.dosage.trim(),
      reason: form.reason.trim(),
      note: form.note.trim(),
    };
    // The first check-in counts from when it was taken, so it moves too.
    if (dose.nextCheckInAt && dose.checkIns.length === 0)
      changes.nextCheckInAt = takenAt + dose.checkInMinutes * MINUTE;
    if (!wasTaken) changes.nextCheckInAt = null;
    dispatch({ type: 'doseChanged', id: dose.id, changes });
    notify('Entry updated');
    onDone();
  }

  return (
    <form className="inset" onSubmit={submit}>
      <div className="choices">
        <button
          type="button"
          aria-pressed={wasTaken}
          onClick={() => change({ status: 'taken' })}
        >
          Took it
        </button>
        <button
          type="button"
          aria-pressed={!wasTaken}
          onClick={() => change({ status: 'skipped' })}
        >
          Skipped it
        </button>
      </div>
      <Field label="Medicine">
        <input
          id={`dose-name-${dose.id}`}
          required
          pattern=".*\S.*"
          maxLength="120"
          value={form.name}
          onChange={(e) => change({ name: e.target.value })}
        />
      </Field>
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
