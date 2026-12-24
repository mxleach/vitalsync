import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { createDose } from '@/lib/schedule';
import { dateTimeInputValue, formatDuration } from '@/lib/time';
import { Field } from './Field';

const matches = (name) => (item) => item.name.toLowerCase() === name.trim().toLowerCase();

// Logs a dose on any day, for catching up or for someone helping out.
export default function AddDoseForm({ startAt, onDone }) {
  const { state, dispatch, now, notify } = useTracker();
  const [form, setForm] = useState({
    name: '',
    dosage: '',
    reason: '',
    note: '',
    takenAt: dateTimeInputValue(startAt),
  });
  const change = (changes) => setForm({ ...form, ...changes });
  const newestFirst = [...state.doses].sort((a, b) => b.takenAt - a.takenAt);
  const names = [...new Set([...state.medicines, ...newestFirst].map((m) => m.name))];
  const known = state.medicines.find(matches(form.name));
  const takenAt = new Date(form.takenAt).getTime();
  const previous = newestFirst.find(
    (d) => d.status === 'taken' && d.takenAt <= takenAt && matches(form.name)(d),
  );

  function changeName(name) {
    const like = state.medicines.find(matches(name)) ?? newestFirst.find(matches(name));
    change({ name, ...(like && { dosage: like.dosage }) });
  }

  function submit(e) {
    e.preventDefault();
    // Keep the spelling they already use.
    const name = known?.name ?? previous?.name ?? form.name.trim();
    const medicine = {
      id: known?.id ?? previous?.medicineId ?? crypto.randomUUID(),
      name,
      dosage: form.dosage.trim(),
      checkInMinutes: 0,
    };
    const dose = createDose(medicine, { takenAt, reason: form.reason.trim() });
    dispatch({ type: 'doseAdded', dose: { ...dose, note: form.note.trim() } });
    notify(`${name} added`);
    onDone();
  }

  return (
    <form className="inset" onSubmit={submit}>
      <Field label="Medicine">
        <input
          id="add-dose-name"
          list="medicine-names"
          autoComplete="off"
          required
          pattern=".*\S.*"
          maxLength="120"
          value={form.name}
          onChange={(e) => changeName(e.target.value)}
        />
      </Field>
      <datalist id="medicine-names">
        {names.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {previous && (
        <p className="warning">
          {previous.name} {previous.dosage} is already logged{' '}
          {formatDuration(takenAt - previous.takenAt)} before this.
        </p>
      )}
      <div className="field-grid">
        <Field label="Dose">
          <input
            id="add-dose-amount"
            placeholder="1 tablet"
            required
            maxLength="120"
            value={form.dosage}
            onChange={(e) => change({ dosage: e.target.value })}
          />
        </Field>
        <Field label="Taken at">
          <input
            id="add-dose-at"
            type="datetime-local"
            required
            max={dateTimeInputValue(now)}
            value={form.takenAt}
            onChange={(e) => change({ takenAt: e.target.value })}
          />
        </Field>
      </div>
      <Field label="What for">
        <input
          id="add-dose-reason"
          placeholder="Optional"
          maxLength="300"
          value={form.reason}
          onChange={(e) => change({ reason: e.target.value })}
        />
      </Field>
      <Field label="Note">
        <input
          id="add-dose-note"
          placeholder="Optional"
          maxLength="2000"
          value={form.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </Field>
      <div className="actions">
        <button className="button primary">Save</button>
        <button type="button" className="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
