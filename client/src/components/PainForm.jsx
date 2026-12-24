import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { dateTimeInputValue } from '@/lib/time';
import { Field } from './Field';
import LabelPicker from './LabelPicker';
import LevelGuide from './LevelGuide';
import SeverityBar from './SeverityBar';

export default function PainForm({ entry, onSubmit, onCancel, onDelete }) {
  const { now } = useTracker();
  const { labelFor } = useLabels();
  const [form, setForm] = useState({
    level: entry.level,
    labelId: entry.labelId,
    note: entry.note,
    at: dateTimeInputValue(entry.at),
  });
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));
  const label = labelFor(form.labelId);

  function submit(e) {
    e.preventDefault();
    onSubmit({ ...form, note: form.note.trim(), at: new Date(form.at).getTime() });
  }

  return (
    <form className="inset" onSubmit={submit}>
      <SeverityBar
        compact
        color={label.color}
        value={form.level}
        caption={label.name}
        onChange={(level) => change({ level })}
      />
      <LevelGuide
        color={label.color}
        value={form.level}
        onChange={(level) => change({ level })}
      />
      <LabelPicker
        value={form.labelId}
        include={entry.labelId}
        onChange={(labelId) => change({ labelId })}
      />
      <Field label="When">
        <input
          id="pain-at"
          type="datetime-local"
          required
          max={dateTimeInputValue(now)}
          value={form.at}
          onChange={(e) => change({ at: e.target.value })}
        />
      </Field>
      <Field label="Note">
        <textarea
          id="pain-form-note"
          rows="2"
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
            Delete entry
          </button>
        )}
      </div>
    </form>
  );
}
