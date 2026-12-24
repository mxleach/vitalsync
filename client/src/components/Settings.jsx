import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import Account from './Account';
import AboutScale from './AboutScale';
import CaptionEditor from './CaptionEditor';
import {
  CheckInChoice,
  DurationChoice,
  formatMinutes,
  LimitChoice,
} from './ChoiceWithCustom';
import LabelCheckIns from './LabelCheckIns';
import LabelEditor from './LabelEditor';

const THEMES = [
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
  { id: 'auto', name: 'Auto' },
];
const GAUGES = [
  { id: 'dial', name: 'Dial' },
  { id: 'bar', name: 'Bar' },
];
const SNOOZE_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 120].map((m) => [m, formatMinutes(m)]);

export default function Settings({ onSignUp }) {
  const { state, dispatch } = useTracker();
  const [showCaptions, setShowCaptions] = useState(false);
  const { theme, gauge, halfSteps, snoozeMinutes, checkInMinutes, checkInLimit } =
    state.settings;
  const change = (changes) => dispatch({ type: 'settingsChanged', changes });

  return (
    <div className="columns">
      <div>
        <section>
          <h2>Appearance</h2>
          <div className="choices theme-choices">
            {THEMES.map(({ id, name }) => (
              <button
                key={id}
                aria-pressed={theme === id}
                onClick={() => change({ theme: id })}
              >
                {name}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>Pain gauge</h2>
          <div className="gauge-options">
            {GAUGES.map(({ id, name }) => (
              <button
                key={id}
                aria-pressed={gauge === id}
                onClick={() => change({ gauge: id })}
              >
                <i className={`gauge-icon icon-${id}`} />
                {name}
              </button>
            ))}
          </div>
          <label className="checkbox">
            <input
              id="setting-half-steps"
              type="checkbox"
              checked={halfSteps}
              onChange={(e) => change({ halfSteps: e.target.checked })}
            />
            Allow half steps, like 6.5
          </label>
        </section>
        <section>
          <div className="section-head">
            <h2>Level captions</h2>
            <button
              className="text-button"
              aria-expanded={showCaptions}
              onClick={() => setShowCaptions(!showCaptions)}
            >
              {showCaptions ? 'Done' : 'Edit'}
            </button>
          </div>
          {showCaptions && <CaptionEditor />}
        </section>
        <section>
          <h2>Check-ins</h2>
          <p className="muted">
            Pick what you’re keeping an eye on. Logging it yourself counts as an answer.
            These show while the app is open.
          </p>
          <LabelCheckIns />
        </section>
        <section>
          <h2>Medicines</h2>
          <CheckInChoice
            id="setting-check-in"
            label="After a new medicine, ask how I feel"
            value={checkInMinutes}
            onChange={(minutes) => change({ checkInMinutes: minutes })}
          />
          <LimitChoice
            id="setting-check-in-limit"
            label="Keep asking"
            value={checkInLimit}
            onChange={(limit) => change({ checkInLimit: limit })}
          />
          <DurationChoice
            id="setting-snooze"
            label="Snooze for"
            value={snoozeMinutes}
            options={SNOOZE_OPTIONS}
            onChange={(minutes) => change({ snoozeMinutes: minutes })}
          />
        </section>
      </div>
      <div>
        <Account onSignUp={onSignUp} />
        <section>
          <h2>Labels</h2>
          <LabelEditor />
        </section>
        <AboutScale />
      </div>
    </div>
  );
}
