import { useRef, useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { createDose, lastTaken } from '@/lib/schedule';
import { formatDuration, formatTime, HOUR } from '@/lib/time';
import { CheckInChoice, LimitChoice } from './ChoiceWithCustom';
import { Field } from './Field';
import TookEarlier from './TookEarlier';

const NEW = 'new';

function DoseForm({ medicine, onDone }) {
  const { state, dispatch, now, notify } = useTracker();
  const [form, setForm] = useState({
    name: '',
    dosage: medicine?.dosage ?? '',
    reason: medicine?.reason ?? '',
    checkInMinutes: medicine?.checkInMinutes ?? state.settings.checkInMinutes,
    checkInLimit: medicine?.checkInLimit,
    remember: true,
  });
  const change = (changes) => setForm({ ...form, ...changes });

  const formRef = useRef(null);
  const previous = medicine && lastTaken(state.doses, medicine.id);
  const isTooSoon = (at) =>
    medicine?.minHoursBetween > 0 &&
    previous?.takenAt <= at &&
    at - previous.takenAt < medicine.minHoursBetween * HOUR;

  function log(at) {
    if (!formRef.current.reportValidity()) return;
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
    if (!medicine && form.remember) dispatch({ type: 'medicineSaved', medicine: taken });
    dispatch({
      type: 'doseAdded',
      dose: createDose(taken, { takenAt: at, reason: form.reason.trim() }),
    });
    notify(
      isTooSoon(at)
        ? `Logged. That’s only ${formatDuration(at - previous.takenAt)} after your last one.`
        : `${taken.name} logged at ${formatTime(at)}`,
    );
    onDone();
  }

  return (
    <form
      ref={formRef}
      className="inset"
      onSubmit={(e) => {
        e.preventDefault();
        log(Date.now());
      }}
    >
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
      {isTooSoon(now) && (
        <p className="warning">
          You set at least {medicine.minHoursBetween}h between doses. It’s been{' '}
          {formatDuration(now - previous.takenAt)} since your last one.
        </p>
      )}
      <div className="actions">
        <button className="button primary">Took it now</button>
        <TookEarlier onPick={log} />
      </div>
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
