import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { CheckInChoice, LimitChoice } from './ChoiceWithCustom';
import { Field } from './Field';
import { DaysField, TimesField } from './ScheduleFields';

const BLANK = {
  name: '',
  dosage: '',
  reason: '',
  kind: 'scheduled',
  times: ['08:00'],
  days: [0, 1, 2, 3, 4, 5, 6],
  checkInMinutes: 0,
  minHoursBetween: 0,
};

export default function MedicineForm({ medicine, onClose }) {
  const { state, dispatch, notify } = useTracker();
  const [form, setForm] = useState(medicine ?? BLANK);
  const change = (changes) => setForm({ ...form, ...changes });
  const isScheduled = form.kind === 'scheduled';

  function changeKind(kind) {
    change({
      kind,
      times: form.times.length ? form.times : BLANK.times,
      days: form.days.length ? form.days : BLANK.days,
    });
  }

  function submit(e) {
    e.preventDefault();
    if (isScheduled && form.days.length === 0) return notify('Pick at least one day');
    dispatch({
      type: 'medicineSaved',
      medicine: {
        ...form,
        id: form.id ?? crypto.randomUUID(),
        createdAt: form.createdAt ?? Date.now(),
        name: form.name.trim(),
        dosage: form.dosage.trim(),
        times: isScheduled ? [...new Set(form.times)].sort() : [],
      },
    });
    notify(`${form.name.trim()} saved`);
    onClose();
  }

  function archive() {
    dispatch({ type: 'medicineArchived', id: medicine.id });
    notify(`${medicine.name} removed. Past doses are kept.`);
    onClose();
  }

  return (
    <form className="inset" onSubmit={submit}>
      <div className="choices">
        <button
          type="button"
          aria-pressed={isScheduled}
          onClick={() => changeKind('scheduled')}
        >
          On a schedule
        </button>
        <button
          type="button"
          aria-pressed={!isScheduled}
          onClick={() => changeKind('asNeeded')}
        >
          As needed
        </button>
      </div>
      <div className="field-grid">
        <Field label="Medicine">
          <input
            id="medicine-name"
            required
            value={form.name}
            onChange={(e) => change({ name: e.target.value })}
          />
        </Field>
        <Field label="Dose">
          <input
            id="medicine-dosage"
            required
            value={form.dosage}
            onChange={(e) => change({ dosage: e.target.value })}
          />
        </Field>
        <Field label="Usually for">
          <input
            id="medicine-reason"
            value={form.reason}
            onChange={(e) => change({ reason: e.target.value })}
          />
        </Field>
        <CheckInChoice
          id="medicine-check-in"
          label="Ask how I feel"
          value={form.checkInMinutes}
          onChange={(checkInMinutes) => change({ checkInMinutes })}
        />
        {form.checkInMinutes > 0 && (
          <LimitChoice
            id="medicine-check-in-limit"
            label="Keep asking"
            value={form.checkInLimit}
            inherited={state.settings.checkInLimit}
            onChange={(checkInLimit) => change({ checkInLimit })}
          />
        )}
        {!isScheduled && (
          <Field label="Hours between doses, from the label">
            <input
              id="medicine-gap"
              type="number"
              min="0"
              max="72"
              step="0.5"
              value={form.minHoursBetween || ''}
              onChange={(e) => change({ minHoursBetween: Number(e.target.value) })}
            />
          </Field>
        )}
      </div>
      {isScheduled && (
        <>
          <h3>Remind me at</h3>
          <TimesField
            id="medicine-time"
            times={form.times}
            onChange={(times) => change({ times })}
          />
          <DaysField days={form.days} onChange={(days) => change({ days })} />
        </>
      )}
      <div className="actions">
        <button className="button primary">Save medicine</button>
        <button type="button" className="button" onClick={onClose}>
          Cancel
        </button>
        {medicine && (
          <button type="button" className="text-button" onClick={archive}>
            Delete medicine
          </button>
        )}
      </div>
    </form>
  );
}
