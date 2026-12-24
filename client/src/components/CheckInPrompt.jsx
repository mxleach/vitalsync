import { useTracker } from '@/hooks/useTracker';
import { isLastCheckIn } from '@/lib/schedule';
import { formatDuration, MINUTE } from '@/lib/time';

const FEELINGS = ['Better', 'Same', 'Worse'];

export default function CheckInPrompt({ dose }) {
  const { state, dispatch, now, notify } = useTracker();

  function answer(feeling) {
    dispatch({ type: 'checkInAnswered', id: dose.id, feeling, at: Date.now() });
    notify(
      isLastCheckIn(dose, state.settings)
        ? 'Noted. That’s the last check-in.'
        : `Noted. I’ll ask again in ${formatDuration(dose.checkInMinutes * MINUTE)}`,
    );
  }

  return (
    <section className="check-in" aria-label={`Check-in for ${dose.name}`}>
      <p>
        <strong>Since the {dose.name}?</strong> {formatDuration(now - dose.takenAt)} ago
        {dose.reason && `, ${dose.reason}`}
      </p>
      <div className="choices">
        {FEELINGS.map((feeling) => (
          <button key={feeling} onClick={() => answer(feeling)}>
            {feeling}
          </button>
        ))}
      </div>
      <button
        className="text-button"
        onClick={() => dispatch({ type: 'checkInsStopped', id: dose.id })}
      >
        Stop asking
      </button>
    </section>
  );
}
