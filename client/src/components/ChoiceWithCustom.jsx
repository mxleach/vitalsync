import { useState } from 'react';

const CUSTOM = 'custom';
const UNITS = { minutes: 1, hours: 60 };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function formatMinutes(minutes) {
  if (minutes < 60) return plural(minutes, 'minute');
  if (minutes % 60 === 0) return plural(minutes / 60, 'hour');
  return `${plural(Math.floor(minutes / 60), 'hour')} ${minutes % 60} min`;
}

// A dropdown of common answers that ends in "Custom…". Picking that shows `children`,
// and so does a saved value that isn't on the list.
function ChoiceWithCustom({ id, label, value, options, onChange, children }) {
  const [isCustom, setIsCustom] = useState(!options.some(([option]) => option === value));

  function pick(e) {
    const custom = e.target.value === CUSTOM;
    setIsCustom(custom);
    if (!custom) onChange(options[e.target.selectedIndex][0]);
  }

  return (
    <div className="field">
      <label htmlFor={id}>
        <span>{label}</span>
      </label>
      <select
        id={id}
        value={isCustom ? CUSTOM : options.findIndex(([option]) => option === value)}
        onChange={pick}
      >
        {options.map(([, text], index) => (
          <option key={text} value={index}>
            {text}
          </option>
        ))}
        <option value={CUSTOM}>Custom…</option>
      </select>
      {isCustom && <div className="custom-choice">{children}</div>}
    </div>
  );
}

export function DurationChoice({ id, label, value, options, max = 24 * 60, onChange }) {
  const [unit, setUnit] = useState(value >= 60 && value % 60 === 0 ? 'hours' : 'minutes');
  const [amount, setAmount] = useState(String(value / UNITS[unit] || 1));

  function change(nextAmount, nextUnit) {
    setAmount(nextAmount);
    setUnit(nextUnit);
    const minutes = Math.round(Number(nextAmount) * UNITS[nextUnit]);
    if (minutes >= 1 && minutes <= max) onChange(minutes);
  }

  return (
    <ChoiceWithCustom
      id={id}
      label={label}
      value={value}
      options={options}
      onChange={onChange}
    >
      <input
        id={`${id}-amount`}
        aria-label={`${label}, amount`}
        type="number"
        inputMode="decimal"
        min="1"
        max={max / UNITS[unit]}
        step={unit === 'hours' ? 0.5 : 1}
        required
        value={amount}
        onChange={(e) => change(e.target.value, unit)}
      />
      <select
        id={`${id}-unit`}
        aria-label={`${label}, unit`}
        value={unit}
        onChange={(e) => change(amount, e.target.value)}
      >
        {Object.keys(UNITS).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </ChoiceWithCustom>
  );
}

const CHECK_IN_MINUTES = [15, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720];
const CHECK_IN_OPTIONS = [
  [0, 'Don’t ask'],
  ...CHECK_IN_MINUTES.map((m) => [
    m,
    `Every ${formatMinutes(m).replace(/^1 hour$/, 'hour')}`,
  ]),
];

export function CheckInChoice(props) {
  return <DurationChoice {...props} options={CHECK_IN_OPTIONS} />;
}

const LIMITS = [1, 2, 3, 4, 6, 8, 12];
const describeLimit = (n) =>
  n === 0 ? 'Until I stop it' : n === 1 ? 'Once' : `${n} times`;
const MAX_LIMIT = 99;

// `inherited` is the Settings value. A medicine that has no limit of its own follows it.
export function LimitChoice({ id, label, value, inherited, onChange }) {
  const [amount, setAmount] = useState(String(value || 5));
  const options = [0, ...LIMITS].map((n) => [n, describeLimit(n)]);
  if (inherited !== undefined)
    options.unshift([
      undefined,
      `Same as Settings (${describeLimit(inherited).toLowerCase()})`,
    ]);

  function change(e) {
    setAmount(e.target.value);
    const limit = Math.round(Number(e.target.value));
    if (limit >= 1 && limit <= MAX_LIMIT) onChange(limit);
  }

  return (
    <ChoiceWithCustom
      id={id}
      label={label}
      value={value}
      options={options}
      onChange={onChange}
    >
      <input
        id={`${id}-amount`}
        aria-label={`${label}, number of times`}
        type="number"
        inputMode="numeric"
        min="1"
        max={MAX_LIMIT}
        required
        value={amount}
        onChange={change}
      />
      <span>times</span>
    </ChoiceWithCustom>
  );
}
