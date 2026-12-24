import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { DEFAULT_CHECK_IN, describeCheckIn } from '@/lib/checkIns';
import { Field } from './Field';
import { DaysField, TimesField } from './ScheduleFields';

const HOUR_OPTIONS = [1, 2, 3, 4, 6, 8];

function LabelCheckIn({ label }) {
  const { dispatch } = useTracker();
  const [open, setOpen] = useState(false);
  const checkIn = { ...DEFAULT_CHECK_IN, ...label.checkIn };

  // `since` stops a new schedule from asking about times that already passed today.
  function change(changes) {
    dispatch({
      type: 'labelChanged',
      id: label.id,
      changes: { checkIn: { ...checkIn, ...changes, since: Date.now() } },
    });
  }

  return (
    <li>
      <div className="row">
        <i className="label-dot" style={{ background: label.color }} />
        <div>
          <strong>{label.name}</strong>
          <small>{describeCheckIn(checkIn)}</small>
        </div>
        <button
          className="text-button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Done' : 'Edit'}
        </button>
      </div>
      {open && (
        <div className="inset">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={checkIn.enabled}
              onChange={(e) => change({ enabled: e.target.checked })}
            />
            Ask me about {label.name}
          </label>
          {checkIn.enabled && (
            <>
              <div className="choices">
                <button
                  type="button"
                  aria-pressed={checkIn.mode === 'times'}
                  onClick={() => change({ mode: 'times' })}
                >
                  Set times
                </button>
                <button
                  type="button"
                  aria-pressed={checkIn.mode === 'interval'}
                  onClick={() => change({ mode: 'interval' })}
                >
                  Every few hours
                </button>
              </div>
              {checkIn.mode === 'times' ? (
                <TimesField
                  id={`check-in-${label.id}`}
                  times={checkIn.times}
                  onChange={(times) => change({ times })}
                />
              ) : (
                <div className="field-grid">
                  <Field label="Every">
                    <select
                      value={checkIn.everyHours}
                      onChange={(e) => change({ everyHours: Number(e.target.value) })}
                    >
                      {HOUR_OPTIONS.map((h) => (
                        <option key={h} value={h}>
                          {h === 1 ? '1 hour' : `${h} hours`}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="From">
                    <input
                      type="time"
                      value={checkIn.from}
                      max={checkIn.until}
                      onChange={(e) => e.target.value && change({ from: e.target.value })}
                    />
                  </Field>
                  <Field label="Until">
                    <input
                      type="time"
                      value={checkIn.until}
                      min={checkIn.from}
                      onChange={(e) =>
                        e.target.value && change({ until: e.target.value })
                      }
                    />
                  </Field>
                </div>
              )}
              <DaysField days={checkIn.days} onChange={(days) => change({ days })} />
            </>
          )}
        </div>
      )}
    </li>
  );
}

export default function LabelCheckIns() {
  const { activeLabels } = useLabels();
  return (
    <ul>
      {activeLabels.map((label) => (
        <LabelCheckIn key={label.id} label={label} />
      ))}
    </ul>
  );
}
