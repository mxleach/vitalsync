import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { createDose, lastTaken } from '@/lib/schedule';
import {
  dayKey,
  formatDuration,
  formatTime,
  HOUR,
  MINUTE,
  timestampFor,
} from '@/lib/time';
import { CheckInChoice, LimitChoice } from './ChoiceWithCustom';
import { Field } from './Field';

const NEW = 'new';

// A time later than now means last night, not tonight.
function resolveTime(time, now) {
  if (!time) return now;
  const today = timestampFor(dayKey(now), time);
  return today > now + MINUTE ? today - 24 * HOUR : today;
}

function DoseForm({ medicine, onDone }) {
  const { state, dispatch, now, notify } = useTracker();
  const [form, setForm] = useState({
    name: '',
    dosage: medicine?.dosage ?? '',
    reason: medicine?.reason ?? '',
    time: '',
    checkInMinutes: medicine?.checkInMinutes ?? state.settings.checkInMinutes,
    checkInLimit: medicine?.checkInLimit,
    remember: true,
  });
  const change = (changes) => setForm({ ...form, ...changes });

  const takenAt = resolveTime(form.time, now);
  const previous = medicine && lastTaken(state.doses, medicine.id);
  const sincePrevious = previous ? takenAt - previous.takenAt : Infinity;
  const tooSoon =
    medicine?.minHoursBetween > 0 &&
    sincePrevious >= 0 &&
    sincePrevious < medicine.minHoursBetween * HOUR;

  function submit(e) {
    e.preventDefault();
    const taken = {
      ...(medicine ?? {
        id: crypto.randomUUID(),
        name: form.name.trim(),
        reason: '',
        kind: 'asNeeded',
        times: [],
        days: [],
        minHoursBetween: 0,
        createdAt: Date.now(),
      }),
      dosage: form.dosage.trim(),
      checkInMinutes: form.checkInMinutes,
      checkInLimit: form.checkInLimit,
    };
    const at = form.time ? takenAt : Date.now();
    if (!medicine && form.remember) dispatch({ type: 'medicineSaved', medicine: taken });
    dispatch({
      type: 'doseAdded',
      dose: createDose(taken, { takenAt: at, reason: form.reason.trim() }),
    });
    notify(`${taken.name} logged at ${formatTime(at)}`);
    onDone();
  }

  return (
    <form className="inset" onSubmit={submit}>
      {!medicine && (
        <Field label="Medicine">
          <input
            id="dose-name"
            required
            value={form.name}
            onChange={(e) => change({ name: e.target.value })}
          />
        </Field>
      )}
      <Field label="What for?">
        <input
          id="dose-reason"
          required
          value={form.reason}
          onChange={(e) => change({ reason: e.target.value })}
        />
      </Field>
      <div className="label-picker">
        {state.labels
          .filter((l) => !l.archived)
          .map((l) => (
            <button
              type="button"
              key={l.id}
              aria-pressed={form.reason === l.name}
              onClick={() => change({ reason: l.name })}
            >
              <i style={{ background: l.color }} />
              {l.name}
            </button>
          ))}
      </div>
      <div className="field-grid">
        <Field label="Dose">
          <input
            id="dose-amount"
            required
            placeholder="1 tablet"
            value={form.dosage}
            onChange={(e) => change({ dosage: e.target.value })}
          />
        </Field>
        <Field label="Time, if not now">
          <input
            id="dose-time"
            type="time"
            value={form.time}
            onChange={(e) => change({ time: e.target.value })}
          />
        </Field>
        <CheckInChoice
          id="dose-check-in"
          label="Ask how I feel"
          value={form.checkInMinutes}
          onChange={(checkInMinutes) => change({ checkInMinutes })}
        />
        {form.checkInMinutes > 0 && (
          <LimitChoice
            id="dose-check-in-limit"
            label="Keep asking"
            value={form.checkInLimit}
            inherited={state.settings.checkInLimit}
            onChange={(checkInLimit) => change({ checkInLimit })}
          />
        )}
      </div>
      {!medicine && (
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={(e) => change({ remember: e.target.checked })}
          />
          Keep it in my list
        </label>
      )}
      {tooSoon && (
        <p className="warning">
          You set at least {medicine.minHoursBetween}h between doses. This is{' '}
          {formatDuration(sincePrevious)} after your last one.
        </p>
      )}
      <button className="button primary">Log it</button>
    </form>
  );
}

export default function AsNeededForm() {
  const { state, now } = useTracker();
  const [selected, setSelected] = useState(null);
  const medicines = state.medicines.filter((m) => m.kind === 'asNeeded' && !m.archived);
  const toggle = (id) => setSelected(selected === id ? null : id);

  return (
    <section>
      <h2>As needed</h2>
      <div className="medicine-picker">
        {medicines.map((m) => {
          const last = lastTaken(state.doses, m.id);
          return (
            <button
              key={m.id}
              aria-pressed={selected === m.id}
              onClick={() => toggle(m.id)}
            >
              <strong>{m.name}</strong>
              <small>
                {last ? `${formatDuration(now - last.takenAt)} ago` : 'Not taken yet'}
              </small>
            </button>
          );
        })}
        <button aria-pressed={selected === NEW} onClick={() => toggle(NEW)}>
          <strong>Something else</strong>
          <small>Type a name</small>
        </button>
      </div>
      {selected && (
        <DoseForm
          key={selected}
          medicine={medicines.find((m) => m.id === selected)}
          onDone={() => setSelected(null)}
        />
      )}
    </section>
  );
}
