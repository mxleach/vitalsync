import { useState } from 'react';
import { useDayEvents } from '@/hooks/useDayEvents';
import { useTracker } from '@/hooks/useTracker';
import { NO_LABEL_COLOR } from '@/lib/color';
import { dayKey } from '@/lib/time';
import EventPicker from './EventPicker';
import { Field } from './Field';
import LabelEditor from './LabelEditor';
import LabelPicker from './LabelPicker';
import LevelGuide from './LevelGuide';
import PainGauge from './PainGauge';

const EVENT_LEVEL = 9; // bad enough to ask whether it was a flare-up or a hospital trip

export default function PainLogger({ initialLabelId, onNavigate }) {
  const { state, dispatch, now, notify } = useTracker();
  const labels = state.labels.filter((l) => !l.archived);
  const [level, setLevel] = useState(3);
  const [labelId, setLabelId] = useState(initialLabelId ?? labels[0]?.id);
  const [note, setNote] = useState('');
  const dayEvents = useDayEvents(dayKey(now));
  const [pickedEvents, setPickedEvents] = useState(null);
  const [showEvents, setShowEvents] = useState(false);
  const [editingLabels, setEditingLabels] = useState(false);

  const label = labels.find((l) => l.id === labelId) ?? labels[0];
  const color = label?.color ?? NO_LABEL_COLOR;

  function add(fields, message, nextView) {
    dispatch({
      type: 'painAdded',
      entry: { id: crypto.randomUUID(), at: Date.now(), note: note.trim(), ...fields },
    });
    if (pickedEvents) dayEvents.save(pickedEvents);
    notify(message);
    onNavigate(nextView);
  }

  const save = (nextView) =>
    add(
      { level, labelId: label?.id ?? null },
      `${label?.name ?? 'Pain'} logged at ${level}`,
      nextView,
    );
  const saveNoPain = () =>
    add({ level: 0, labelId: null }, 'No pain logged. Glad to hear it.', 'calendar');

  return (
    <div className="logger">
      <section>
        <h1>How bad is it right now?</h1>
        <PainGauge
          color={color}
          value={level}
          caption={label?.name}
          onChange={setLevel}
        />
        <LevelGuide color={color} value={level} onChange={setLevel} />
      </section>
      <section>
        <div className="section-head">
          <h2>What is it?</h2>
          <button
            className="text-button"
            aria-expanded={editingLabels}
            onClick={() => setEditingLabels(!editingLabels)}
          >
            {editingLabels ? 'Done' : 'Edit labels'}
          </button>
        </div>
        {editingLabels ? (
          <LabelEditor onAdded={setLabelId} />
        ) : (
          <LabelPicker value={label?.id} onChange={setLabelId} />
        )}
        <Field label="Note">
          <input
            id="pain-note"
            placeholder="Optional"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        {showEvents || level >= EVENT_LEVEL || pickedEvents ? (
          <>
            <h3>Anything special about today?</h3>
            <EventPicker
              value={pickedEvents ?? dayEvents.names}
              locked={dayEvents.locked}
              onChange={setPickedEvents}
            />
          </>
        ) : (
          <button className="text-button" onClick={() => setShowEvents(true)}>
            Add a special event
          </button>
        )}
        <div className="actions">
          <button className="button primary" onClick={() => save('calendar')}>
            Save
          </button>
          <button className="button" onClick={() => save('medicines')}>
            Save and log a medicine
          </button>
          <button className="text-button" onClick={saveNoPain}>
            No pain today
          </button>
        </div>
      </section>
    </div>
  );
}
