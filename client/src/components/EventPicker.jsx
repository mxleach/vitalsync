import { useState } from 'react';
import { EVENT_NAMES } from '@/lib/events';

// `locked` names can't be turned off here, like a hospital stay that covers other days too.
export default function EventPicker({ value, locked = [], onChange }) {
  const [custom, setCustom] = useState(null);
  const names = [...new Set([...EVENT_NAMES, ...value])];

  function toggle(name) {
    onChange(value.includes(name) ? value.filter((n) => n !== name) : [...value, name]);
  }

  function addCustom() {
    const name = custom.trim();
    if (name && !value.includes(name)) onChange([...value, name]);
    setCustom(null);
  }

  return (
    <div className="event-picker">
      <div className="label-picker" role="group" aria-label="Special events">
        {names.map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={value.includes(name)}
            disabled={locked.includes(name)}
            onClick={() => toggle(name)}
          >
            {name}
          </button>
        ))}
        {custom === null && (
          <button type="button" onClick={() => setCustom('')}>
            Something else
          </button>
        )}
      </div>
      {custom !== null && (
        <input
          aria-label="Name the event"
          placeholder="Name it, then press return"
          autoFocus
          maxLength="80"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onBlur={addCustom}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.currentTarget.blur();
          }}
        />
      )}
    </div>
  );
}
