import { useState } from 'react';
import { useEventNames } from '@/hooks/useEventNames';
import { Field } from './Field';

export default function EventForm({ event, onSubmit, onCancel, onDelete }) {
  const { names, remember } = useEventNames();
  const [form, setForm] = useState({
    name: event.name,
    start: event.start,
    end: event.end,
    note: event.note,
  });
  const change = (changes) => setForm({ ...form, ...changes });

  function submit(e) {
    e.preventDefault();
    const name = form.name.trim();
    remember(name);
    onSubmit({ ...form, name, note: form.note.trim() });
  }

  return (
    <form className="inset" onSubmit={submit}>
      <Field label="What happened?">
        <input
          id="event-name"
          required
          pattern=".*\S.*"
          placeholder="Flare-up, ER trip, surgery…"
          maxLength="80"
          value={form.name}
          onChange={(e) => change({ name: e.target.value })}
        />
      </Field>
      <div className="label-picker">
        {names.map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={form.name === name}
            onClick={() => change({ name })}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="field-grid">
        <Field label="From">
          <input
            id="event-start"
            type="date"
            required
            value={form.start}
            onChange={(e) => {
              const start = e.target.value;
              change({ start, end: form.end < start ? start : form.end });
            }}
          />
        </Field>
        <Field label="To">
          <input
            id="event-end"
            type="date"
            required
            min={form.start}
            value={form.end}
            onChange={(e) => change({ end: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Note">
        <textarea
          id="event-note"
          rows="2"
          maxLength="2000"
          value={form.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </Field>
      <div className="actions">
        <button className="button primary">Save</button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
        {onDelete && (
          <button type="button" className="text-button" onClick={onDelete}>
            Delete event
          </button>
        )}
      </div>
    </form>
  );
}
