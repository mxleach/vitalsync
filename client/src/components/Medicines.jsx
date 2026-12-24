import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { describeDays } from '@/lib/checkIns';
import { dayKey, formatTime, timestampFor } from '@/lib/time';
import AsNeededForm from './AsNeededForm';
import DoseRow from './DoseRow';
import MedicineForm from './MedicineForm';
import ReminderList from './ReminderList';

const NEW = 'new';

function describeSchedule({ kind, times, days }) {
  if (kind === 'asNeeded') return 'As needed';
  const clock = times
    .map((time) => formatTime(timestampFor('2000-01-01', time)))
    .join(', ');
  return `${clock}, ${describeDays(days)}`;
}

export default function Medicines() {
  const { state, now } = useTracker();
  const [openForm, setOpenForm] = useState(null);
  const toggle = (id) => setOpenForm(openForm === id ? null : id);
  const loggedToday = state.doses
    .filter((d) => dayKey(d.takenAt) === dayKey(now))
    .sort((a, b) => b.takenAt - a.takenAt);

  return (
    <div className="columns">
      <div>
        <ReminderList />
        <section>
          <h2>Logged today</h2>
          {loggedToday.length ? (
            <ul>
              {loggedToday.map((dose) => (
                <DoseRow key={dose.id} dose={dose} />
              ))}
            </ul>
          ) : (
            <p className="muted">No doses yet.</p>
          )}
        </section>
      </div>
      <div>
        <AsNeededForm />
        <section>
          <div className="section-head">
            <h2>My medicines</h2>
            <button className="button" onClick={() => toggle(NEW)}>
              Add medicine
            </button>
          </div>
          {openForm === NEW && <MedicineForm onClose={() => setOpenForm(null)} />}
          <ul>
            {state.medicines
              .filter((m) => !m.archived)
              .map((medicine) => (
                <li key={medicine.id}>
                  <div className="row">
                    <div>
                      <strong>{medicine.name}</strong> {medicine.dosage}
                      <small>{describeSchedule(medicine)}</small>
                    </div>
                    <button className="text-button" onClick={() => toggle(medicine.id)}>
                      {openForm === medicine.id ? 'Close' : 'Edit'}
                    </button>
                  </div>
                  {openForm === medicine.id && (
                    <MedicineForm medicine={medicine} onClose={() => setOpenForm(null)} />
                  )}
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
