import { useState } from 'react';
import EventPicker from './EventPicker';

// Tucked away until it's wanted. Picked events stay visible after it's closed.
export default function EventToggle({ value, locked, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="event-toggle">
      <button
        type="button"
        className="text-button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide special events' : 'Log special event'}
      </button>
      {!open && value.length > 0 && <p>★ {value.join(', ')}</p>}
      {open && <EventPicker value={value} locked={locked} onChange={onChange} />}
    </div>
  );
}
