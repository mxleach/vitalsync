import { useTracker } from '@/hooks/useTracker';
import { periodsOn } from '@/lib/periods';
import { dayKey, timestampFor } from '@/lib/time';
import DoseRow from './DoseRow';
import PainRow from './PainRow';
import PeriodRow from './PeriodRow';

export default function DayDetails({ day }) {
  const { state } = useTracker();
  const pain = state.painEntries
    .filter((e) => dayKey(e.at) === day)
    .sort((a, b) => a.at - b.at);
  const periods = periodsOn(state.periods, day);
  const doses = state.doses
    .filter((d) => dayKey(d.takenAt) === day)
    .sort((a, b) => a.takenAt - b.takenAt);
  const isEmpty = pain.length + periods.length + doses.length === 0;

  return (
    <section>
      <h2>
        {new Date(timestampFor(day, '12:00')).toLocaleDateString([], {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })}
      </h2>
      {isEmpty && <p className="muted">Nothing logged.</p>}
      <ul>
        {pain.map((entry) => (
          <PainRow key={entry.id} entry={entry} />
        ))}
        {periods.map((period) => (
          <PeriodRow key={period.id} period={period} />
        ))}
        {doses.map((dose) => (
          <DoseRow key={dose.id} dose={dose} />
        ))}
      </ul>
    </section>
  );
}
