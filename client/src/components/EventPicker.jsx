import { useId, useState } from 'react';
import { useEventNames } from '@/hooks/useEventNames';

// `value` is the list of names picked. `locked` ones can't be turned off here, like a
// hospital stay that covers other days too.
export default function EventPicker({ value, locked = [], onChange }) {
  const { names, canEdit, remember, forget } = useEventNames();
  const [draft, setDraft] = useState('');
  const inputId = useId();
  const shown = [...new Set([...names, ...value])];

  const toggle = (name) =>
    onChange(value.includes(name) ? value.filter((n) => n !== name) : [...value, name]);

  function add() {
    const name = draft.trim();
    if (!name) return;
    const match = shown.find((n) => n.toLowerCase() === name.toLowerCase()) ?? name;
    remember(match);
    if (!value.includes(match)) onChange([...value, match]);
    setDraft('');
  }

  return (
    <div className="event-picker">
      {shown.length > 0 && (
        <div className="label-picker" role="group" aria-label="Special events">
          {shown.map((name) => {
            const isPicked = value.includes(name);
            return (
              <span className="event-label" key={name}>
                <button
                  type="button"
                  aria-pressed={isPicked}
                  disabled={locked.includes(name)}
                  onClick={() => toggle(name)}
                >
                  {name}
                </button>
                {canEdit && !isPicked && (
                  <button
                    type="button"
                    className="remove"
                    aria-label={`Remove the ${name} label`}
                    onClick={() => forget(name)}
                  >
                    ×
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}
      <div className="add-event">
        <input
          id={inputId}
          aria-label="New event label"
          placeholder="Flare-up, ER trip, surgery…"
          maxLength="80"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            add();
          }}
        />
        <button type="button" className="button" disabled={!draft.trim()} onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
}
