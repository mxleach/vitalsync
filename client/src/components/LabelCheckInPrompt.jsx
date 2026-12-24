import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { formatTime, MINUTE } from '@/lib/time';
import LevelGuide from './LevelGuide';
import SeverityBar from './SeverityBar';

const FIRST_LEVEL = 3;

export default function LabelCheckInPrompt({ label, askedAt }) {
  const { state, dispatch, notify } = useTracker();
  const { snoozeMinutes } = state.settings;
  const last = state.painEntries
    .filter((e) => e.labelId === label.id)
    .reduce((latest, e) => (!latest || e.at > latest.at ? e : latest), null);
  const [level, setLevel] = useState(last?.level ?? FIRST_LEVEL);
  const [open, setOpen] = useState(false);

  function log(value) {
    dispatch({
      type: 'painAdded',
      entry: {
        id: crypto.randomUUID(),
        at: Date.now(),
        level: value,
        labelId: label.id,
        note: '',
      },
    });
    notify(`${label.name} logged at ${value}`);
  }

  const setStatus = (status) =>
    dispatch({ type: 'checkInStatusChanged', labelId: label.id, status });

  return (
    <section
      className="check-in label-check-in"
      aria-label={`Check-in for ${label.name}`}
    >
      <p>
        <i className="label-dot" style={{ background: label.color }} />
        <strong>{label.name}: how is it now?</strong> {formatTime(askedAt)} check-in
      </p>
      {open && (
        <>
          <SeverityBar
            compact
            color={label.color}
            value={level}
            caption={label.name}
            onChange={setLevel}
          />
          <LevelGuide color={label.color} value={level} onChange={setLevel} />
        </>
      )}
      <div className="actions">
        {open ? (
          <button className="button primary" onClick={() => log(level)}>
            Save
          </button>
        ) : (
          <button className="button primary" onClick={() => setOpen(true)}>
            Log it
          </button>
        )}
        {!open && last && (
          <button className="button" onClick={() => log(last.level)}>
            Still a {last.level}
          </button>
        )}
        <button
          className="text-button"
          onClick={() => setStatus({ snoozedUntil: Date.now() + snoozeMinutes * MINUTE })}
        >
          Snooze {snoozeMinutes} min
        </button>
        <button className="text-button" onClick={() => setStatus({ skipped: askedAt })}>
          Skip
        </button>
      </div>
    </section>
  );
}
