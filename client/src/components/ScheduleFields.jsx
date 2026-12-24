import { WEEKDAYS } from '@/lib/time';

export function TimesField({ id, times, onChange }) {
  return (
    <div className="actions">
      {times.map((time, index) => (
        <span className="time-field" key={index}>
          <input
            id={`${id}-${index}`}
            aria-label={`Time ${index + 1}`}
            type="time"
            required
            value={time}
            onChange={(e) =>
              e.target.value &&
              onChange(times.map((t, i) => (i === index ? e.target.value : t)))
            }
          />
          {times.length > 1 && (
            <button
              type="button"
              className="text-button"
              onClick={() => onChange(times.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          )}
        </span>
      ))}
      <button
        type="button"
        className="text-button"
        onClick={() => onChange([...times, '12:00'])}
      >
        Add a time
      </button>
    </div>
  );
}

export function DaysField({ days, onChange }) {
  const toggle = (day) =>
    onChange(days.includes(day) ? days.filter((d) => d !== day) : [...days, day]);
  return (
    <div className="choices days">
      {WEEKDAYS.map((name, day) => (
        <button
          type="button"
          key={name}
          aria-pressed={days.includes(day)}
          onClick={() => toggle(day)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
