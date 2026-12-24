import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { formatDuration, formatTime, mostRecentTime, MINUTE } from '@/lib/time';

const MINUTES_AGO = [15, 30, 60, 120, 240];

// One tap to say when. `dueAt` adds a shortcut for having taken it on time.
export default function TookEarlier({ dueAt, onPick }) {
  const { now } = useTracker();
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState('');

  function pick(at) {
    setOpen(false);
    onPick(at);
  }

  if (!open) {
    return (
      <button type="button" className="button" onClick={() => setOpen(true)}>
        Took it earlier
      </button>
    );
  }
  return (
    <div className="took-earlier">
      <p>
        <strong>When?</strong>
      </p>
      <div className="label-picker">
        {dueAt < now && (
          <button type="button" onClick={() => pick(dueAt)}>
            On time, {formatTime(dueAt)}
          </button>
        )}
        {MINUTES_AGO.map((minutes) => (
          <button
            type="button"
            key={minutes}
            onClick={() => pick(Date.now() - minutes * MINUTE)}
          >
            {formatDuration(minutes * MINUTE)} ago
          </button>
        ))}
      </div>
      <div className="actions">
        <input
          type="time"
          aria-label="Time taken"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
        <button
          type="button"
          className="button"
          disabled={!time}
          onClick={() => pick(mostRecentTime(time, Date.now()))}
        >
          Use this time
        </button>
        <button type="button" className="text-button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
