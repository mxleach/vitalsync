import { useState } from 'react';
import { useDayEvents } from '@/hooks/useDayEvents';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { dateTimeInputValue, dayKey } from '@/lib/time';
import EventPicker from './EventPicker';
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
    helped: entry.helped ?? '',
    worsened: entry.worsened ?? '',
    at: dateTimeInputValue(entry.at),
  });
  const day = form.at.slice(0, 10) || dayKey(now);
  const dayEvents = useDayEvents(day);
  const [pickedEvents, setPickedEvents] = useState(null);
  // New entries for a day that's over are hindsight. Editing doesn't change that later.
  const fromMemory = entry.id ? Boolean(entry.fromMemory) : day < dayKey(now);
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));
  const label = labelFor(form.labelId);

  function submit(e) {
    e.preventDefault();
    onSubmit({
      ...form,
      fromMemory,
      note: form.note.trim(),
      helped: form.helped.trim(),
      worsened: form.worsened.trim(),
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
      {fromMemory && (
        <>
          <p className="muted">This is a past day, so it’s marked as from memory.</p>
          <Field label="What helped?">
            <input
              id="pain-helped"
              placeholder="Optional"
              maxLength="2000"
              value={form.helped}
              onChange={(e) => change({ helped: e.target.value })}
            />
          </Field>
          <Field label="What made it worse?">
            <input
              id="pain-worsened"
              placeholder="Optional"
              maxLength="2000"
              value={form.worsened}
              onChange={(e) => change({ worsened: e.target.value })}
            />
          </Field>
        </>
      )}
      <Field label="Note">
        <textarea
          id="pain-form-note"
          rows="2"
          value={form.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </Field>
      <h3>Special event that day?</h3>
      <EventPicker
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
