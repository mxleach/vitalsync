import { useAuth } from '@/hooks/useAuth';
import { useTracker } from '@/hooks/useTracker';
import AboutScale from './AboutScale';
import Account from './Account';
import CaptionEditor from './CaptionEditor';
import {
  CheckInChoice,
  DurationChoice,
  formatMinutes,
  LimitChoice,
} from './ChoiceWithCustom';
import LabelCheckIns from './LabelCheckIns';
import LabelEditor from './LabelEditor';
import Notifications from './Notifications';
import Sharing from './Sharing';
import WidgetSetup from './WidgetSetup';

const THEMES = [
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
  { id: 'auto', name: 'Auto' },
];
const COLOR_MODES = [
  { id: 'level', name: 'Green to red' },
  { id: 'label', name: 'Label’s color' },
];
const DAY_LEVELS = [
  { id: 'overall', name: 'Whole day' },
  { id: 'worst', name: 'Worst moment' },
];
const SNOOZE_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 120].map((m) => [m, formatMinutes(m)]);

function Group({ title, hint, children }) {
  return (
    <details className="settings-group">
      <summary>
        <span>
          <strong>{title}</strong>
          <small>{hint}</small>
        </span>
      </summary>
      <div>{children}</div>
    </details>
  );
}

function Choices({ label, options, value, onChange }) {
  return (
    <>
      <h3>{label}</h3>
      <div className="choices" role="group" aria-label={label}>
        {options.map(({ id, name }) => (
          <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
            {name}
          </button>
        ))}
      </div>
    </>
  );
}

export default function Settings({ onSignUp, onLogIn, onOpenShare }) {
  const { user } = useAuth();
  const { state, dispatch } = useTracker();
  const {
    theme,
    colorBy,
    dayLevel,
    halfSteps,
    snoozeMinutes,
    checkInMinutes,
    checkInLimit,
  } = state.settings;
  const change = (changes) => dispatch({ type: 'settingsChanged', changes });

  return (
    <div className="settings">
      <h1>Settings</h1>
      <Account onSignUp={onSignUp} onLogIn={onLogIn} />
      {user && (
        <Group title="Sharing" hint="Let someone you trust see your log">
          <Sharing onOpen={onOpenShare} />
        </Group>
      )}
      {user && (
        <Group
          title="Notifications"
          hint="Reminders, and news from people who share with you"
        >
          <Notifications />
        </Group>
      )}
      <Group title="Labels" hint="The things you keep track of">
        <LabelEditor />
      </Group>
      <Group title="Look" hint="Light or dark, colors and half steps">
        <Choices
          label="Theme"
          options={THEMES}
          value={theme}
          onChange={(id) => change({ theme: id })}
        />
        <Choices
          label="Color pain levels by"
          options={COLOR_MODES}
          value={colorBy}
          onChange={(id) => change({ colorBy: id })}
        />
        <Choices
          label="Rate each day by"
          options={DAY_LEVELS}
          value={dayLevel}
          onChange={(id) => change({ dayLevel: id })}
        />
        <label className="checkbox">
          <input
            id="setting-half-steps"
            type="checkbox"
            checked={halfSteps}
            onChange={(e) => change({ halfSteps: e.target.checked })}
          />
          Allow half steps, like 6.5
        </label>
      </Group>
      <Group title="Check-ins" hint="When the app asks how you’re doing">
        <p className="muted">
          Logging something yourself counts as an answer. They show in the app, and as
          notifications if you turn those on.
        </p>
        <LabelCheckIns />
        <h3>After medicine</h3>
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
      </Group>
      <Group title="Pain scale" hint="What each number means, and why">
        <CaptionEditor />
        <AboutScale />
      </Group>
      {user && (
        <Group title="iPhone widget" hint="Optional, for your Home Screen">
          <WidgetSetup />
        </Group>
      )}
    </div>
  );
}
