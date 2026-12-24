import { useState } from 'react';
import { useDayEvents } from '@/hooks/useDayEvents';
import { useLabels } from '@/hooks/useLabels';
import { useMemory } from '@/hooks/useMemory';
import { useTracker } from '@/hooks/useTracker';
import { dateTimeInputValue, dayKey } from '@/lib/time';
import EventToggle from './EventToggle';
import { Field } from './Field';
import LabelPicker from './LabelPicker';
import LevelGuide from './LevelGuide';
import MemoryFields from './MemoryFields';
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
  const day = form.at.slice(0, 10) || dayKey(now);
  const dayEvents = useDayEvents([{ start: day, end: day }]);
  const [pickedEvents, setPickedEvents] = useState(null);
  const memory = useMemory(day, entry);
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));
  const label = labelFor(form.labelId);

  function submit(e) {
    e.preventDefault();
    onSubmit({
      ...form,
      ...memory.fields,
      note: form.note.trim(),
      at: new Date(form.at).getTime(),
    });
    if (pickedEvents) dayEvents.save(pickedEvents);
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
      {memory.isPast && <MemoryFields value={memory.value} onChange={memory.onChange} />}
      <Field label="Note">
        <textarea
          id="pain-form-note"
          rows="2"
          value={form.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </Field>
      <EventToggle
        value={pickedEvents ?? dayEvents.names}
        locked={dayEvents.locked}
        onChange={setPickedEvents}
      />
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
