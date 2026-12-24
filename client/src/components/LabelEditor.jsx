import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';

function LabelRow({ label, isTaken }) {
  const { state, dispatch, notify } = useTracker();
  const [name, setName] = useState(label.name);
  const [confirming, setConfirming] = useState(false);
  const entryCount = [...state.painEntries, ...state.periods].filter(
    (e) => e.labelId === label.id,
  ).length;

  function saveName() {
    const next = name.trim();
    if (next === label.name) return;
    if (!next || isTaken(next, label.id)) {
      setName(label.name);
      notify(next ? `You already have “${next}”` : 'A label needs a name');
      return;
    }
    dispatch({ type: 'labelChanged', id: label.id, changes: { name: next } });
  }

  function remove() {
    dispatch({ type: 'labelDeleted', id: label.id });
    notify(`${label.name} deleted`);
  }

  if (confirming) {
    return (
      <li className="label-row">
        <p>
          Delete {label.name}?
          {entryCount > 0 &&
            ` Your ${entryCount} past ${entryCount === 1 ? 'entry keeps' : 'entries keep'} its name and color.`}
        </p>
        <button className="button danger" onClick={remove}>
          Delete
        </button>
        <button className="button" onClick={() => setConfirming(false)}>
          Keep
        </button>
      </li>
    );
  }

  return (
    <li className="label-row">
      <input
        type="color"
        id={`color-${label.id}`}
        aria-label={`Color for ${label.name}`}
        value={label.color}
        onChange={(e) =>
          dispatch({
            type: 'labelChanged',
            id: label.id,
            changes: { color: e.target.value },
          })
        }
      />
      <input
        id={`name-${label.id}`}
        aria-label={`Name for ${label.name}`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={saveName}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button
        className="text-button"
        onClick={() => setConfirming(true)}
        aria-label={`Delete ${label.name}`}
      >
        Delete
      </button>
    </li>
  );
}

export default function LabelEditor({ onAdded }) {
  const { state, dispatch, notify } = useTracker();
  const [draft, setDraft] = useState({ name: '', color: '#7a4fc9' });
  const labels = state.labels.filter((l) => !l.archived);
  const isTaken = (name, exceptId) =>
    labels.some((l) => l.id !== exceptId && l.name.toLowerCase() === name.toLowerCase());

  function addLabel(e) {
    e.preventDefault();
    const name = draft.name.trim();
    if (isTaken(name)) return notify(`You already have “${name}”`);
    const label = { id: crypto.randomUUID(), name, color: draft.color };
    dispatch({ type: 'labelAdded', label });
    onAdded?.(label.id);
    setDraft({ ...draft, name: '' });
  }

  return (
    <div className="label-editor">
      <ul>
        {labels.map((label) => (
          <LabelRow key={label.id} label={label} isTaken={isTaken} />
        ))}
      </ul>
      <form className="label-row" onSubmit={addLabel}>
        <input
          type="color"
          id="new-label-color"
          aria-label="New label color"
          value={draft.color}
          onChange={(e) => setDraft({ ...draft, color: e.target.value })}
        />
        <input
          id="new-label-name"
          aria-label="New label name"
          placeholder="New label"
          required
          pattern=".*\S.*"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <button className="button">Add</button>
      </form>
    </div>
  );
}
