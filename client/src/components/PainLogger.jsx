import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDayEvents } from '@/hooks/useDayEvents';
import { useMemory } from '@/hooks/useMemory';
import { useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import { NO_LABEL_COLOR } from '@/lib/color';
import { nextGreeting } from '@/lib/greetings';
import { dateTimeInputValue, dayKey } from '@/lib/time';
import EventToggle from './EventToggle';
import { Field } from './Field';
import LabelEditor from './LabelEditor';
import LabelPicker from './LabelPicker';
import LevelGuide from './LevelGuide';
import MemoryFields from './MemoryFields';
import PainGauge from './PainGauge';
import TellPeople from './TellPeople';

export default function PainLogger({ initialLabelId, onNavigate }) {
  const { user } = useAuth();
  const { state, dispatch, now, notify } = useTracker();
  const [greeting] = useState(() => nextGreeting(user?.name));
  const labels = state.labels.filter((l) => !l.archived);
  const [level, setLevel] = useState(3);
  const [labelId, setLabelId] = useState(initialLabelId ?? labels[0]?.id);
  const [note, setNote] = useState('');
  const [when, setWhen] = useState(''); // empty means now
  const day = when.slice(0, 10) || dayKey(now);
  const memory = useMemory(day);
  const dayEvents = useDayEvents([{ start: day, end: day }]);
  const [pickedEvents, setPickedEvents] = useState(null);
  const [peopleToTell, setPeopleToTell] = useState([]);
  const [editingLabels, setEditingLabels] = useState(false);

  const label = labels.find((l) => l.id === labelId) ?? labels[0];
  const color = label?.color ?? NO_LABEL_COLOR;

  function add(fields, { message, summary, nextView }) {
    const at = when ? Math.min(new Date(when).getTime(), Date.now()) : Date.now();
    dispatch({
      type: 'painAdded',
      entry: {
        id: crypto.randomUUID(),
        at,
        note: note.trim(),
        ...memory.fields,
        ...fields,
      },
    });
    if (pickedEvents) dayEvents.save(pickedEvents);
    notify(message);
    for (const id of peopleToTell)
      api
        .tellPerson(id, summary)
        .catch((problem) =>
          notify(`Saved, but the message didn’t send. ${problem.message}`),
        );
    onNavigate(nextView, day);
  }

  const name = label?.name ?? 'Pain';
  const save = (nextView) =>
    add(
      { level, labelId: label?.id ?? null },
      {
        message: `${name} logged at ${level}`,
        summary: `${name} at ${level} out of 10.`,
        nextView,
      },
    );
  const saveNoPain = () =>
    add(
      { level: 0, labelId: null },
      {
        message: 'No pain logged. Glad to hear it.',
        summary: memory.isPast ? 'No pain that day.' : 'No pain today.',
        nextView: 'calendar',
      },
    );

  return (
    <div className="logger">
      <section>
        <h1>{greeting}</h1>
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
        {when ? (
          <>
            <Field label="When">
              <input
                id="pain-when"
                type="datetime-local"
                max={dateTimeInputValue(now)}
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            </Field>
            <button className="text-button" onClick={() => setWhen('')}>
              Use now instead
            </button>
          </>
        ) : (
          <button
            className="text-button when-toggle"
            onClick={() => setWhen(dateTimeInputValue(now))}
          >
            Log it for an earlier time or day
          </button>
        )}
        {memory.isPast && (
          <MemoryFields value={memory.value} onChange={memory.onChange} />
        )}
        <Field label="Note">
          <input
            id="pain-note"
            placeholder="Optional"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <EventToggle
          value={pickedEvents ?? dayEvents.names}
          locked={dayEvents.locked}
          onChange={setPickedEvents}
        />
        <TellPeople value={peopleToTell} onChange={setPeopleToTell} />
        <div className="actions">
          <button className="button primary" onClick={() => save('calendar')}>
            Save
          </button>
          <button className="button" onClick={() => save('medicines')}>
            Save and log a medicine
          </button>
          <button className="text-button" onClick={saveNoPain}>
            {memory.isPast ? 'No pain that day' : 'No pain today'}
          </button>
        </div>
      </section>
    </div>
  );
}
