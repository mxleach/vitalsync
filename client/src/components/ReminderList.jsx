import { useTracker } from '@/hooks/useTracker';
import { createDose, remindersForDay } from '@/lib/schedule';
import { dayKey, formatDuration, formatTime, MINUTE } from '@/lib/time';

function describe({ status, dose, dueAt, snoozedUntil }, now) {
  if (status === 'taken') return `Taken at ${formatTime(dose.takenAt)}`;
  if (status === 'skipped') return 'Skipped';
  if (status === 'due')
    return now - dueAt > MINUTE ? `Due ${formatDuration(now - dueAt)} ago` : 'Due now';
  if (snoozedUntil > now) return `Snoozed until ${formatTime(snoozedUntil)}`;
  return `In ${formatDuration(dueAt - now)}`;
}

function Reminder({ reminder }) {
  const { state, dispatch, now, notify } = useTracker();
  const { snoozeMinutes } = state.settings;
  const { medicine, dueAt, slot, status, dose } = reminder;
  const isLate = status === 'due' && now - dueAt > 5 * MINUTE;

  function log(takenAt, newStatus = 'taken') {
    dispatch({
      type: 'doseAdded',
      dose: createDose(medicine, { takenAt, slot, status: newStatus }),
    });
    notify(
      newStatus === 'taken'
        ? `${medicine.name} taken at ${formatTime(takenAt)}`
        : `${medicine.name} skipped`,
    );
  }

  function snooze() {
    dispatch({
      type: 'reminderSnoozed',
      key: reminder.key,
      until: Date.now() + snoozeMinutes * MINUTE,
    });
  }

  return (
    <li className="reminder" data-status={status}>
      <time>{formatTime(dueAt)}</time>
      <div>
        <strong>{medicine.name}</strong> {medicine.dosage}
        <small>{describe(reminder, now)}</small>
        {!dose && (
          <div className="actions">
            <button className="button primary" onClick={() => log(Date.now())}>
              Took it now
            </button>
            {isLate && (
              <button className="button" onClick={() => log(dueAt)}>
                Took it at {formatTime(dueAt)}
              </button>
            )}
            {status === 'due' && (
              <button className="text-button" onClick={snooze}>
                Snooze {snoozeMinutes} min
              </button>
            )}
            <button className="text-button" onClick={() => log(Date.now(), 'skipped')}>
              Skip
            </button>
          </div>
        )}
      </div>
      {dose && (
        <button
          className="text-button"
          onClick={() => dispatch({ type: 'doseDeleted', id: dose.id })}
        >
          Undo
        </button>
      )}
    </li>
  );
}

export default function ReminderList() {
  const { state, now } = useTracker();
  const reminders = remindersForDay(state, dayKey(now), now);
  return (
    <section>
      <h2>Today</h2>
      {reminders.length === 0 && <p className="muted">Nothing scheduled today.</p>}
      <ul>
        {reminders.map((r) => (
          <Reminder key={r.key} reminder={r} />
        ))}
      </ul>
    </section>
  );
}
