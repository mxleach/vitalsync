import { useState } from 'react';
import { useRangeSelection } from '@/hooks/useRangeSelection';
import { useTracker } from '@/hooks/useTracker';
import { daysInMonths } from '@/lib/periods';
import { isLabelUsed } from '@/lib/reducer';
import { dayKey } from '@/lib/time';
import DayDetails from './DayDetails';
import HindsightForm from './HindsightForm';
import MonthGrid from './MonthGrid';
import YearGrid from './YearGrid';

export default function Calendar() {
  const { state, now } = useTracker();
  const today = dayKey(now);
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(
    () => new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1),
  );
  const [selectedDay, setSelectedDay] = useState(today);
  const [hindsight, setHindsight] = useState(false);
  const [unit, setUnit] = useState('days');
  const { range, clear, select, gridProps } = useRangeSelection({
    max: unit === 'days' ? today : thisMonth,
  });

  const byMonths = hindsight && unit === 'months';
  const monthKey = dayKey(month).slice(0, 7);
  const days = range && (byMonths ? daysInMonths(range.start, range.end, today) : range);
  // Deleted labels stay in the key while old entries still use them.
  const legendLabels = state.labels.filter(
    (l) => !l.archived || isLabelUsed(state, l.id),
  );

  function step(by) {
    setMonth(
      new Date(
        month.getFullYear() + (byMonths ? by : 0),
        month.getMonth() + (byMonths ? 0 : by),
        1,
      ),
    );
  }

  function changeUnit(next) {
    setUnit(next);
    clear();
  }

  function selectWholeMonth() {
    const whole = daysInMonths(monthKey, monthKey, today);
    select(whole.start, whole.end);
  }

  function toggleHindsight() {
    setHindsight(!hindsight);
    changeUnit('days');
  }

  return (
    <div className="columns">
      <section>
        <div className="section-head">
          <h1>
            {byMonths
              ? month.getFullYear()
              : month.toLocaleDateString([], { month: 'long', year: 'numeric' })}
          </h1>
          <div className="steps">
            <button
              aria-label={byMonths ? 'Previous year' : 'Previous month'}
              onClick={() => step(-1)}
            >
              ←
            </button>
            <button
              aria-label={byMonths ? 'Next year' : 'Next month'}
              onClick={() => step(1)}
            >
              →
            </button>
          </div>
        </div>
        {hindsight && (
          <div className="actions hindsight-bar">
            <div className="choices">
              <button aria-pressed={unit === 'days'} onClick={() => changeUnit('days')}>
                Days
              </button>
              <button
                aria-pressed={unit === 'months'}
                onClick={() => changeUnit('months')}
              >
                Months
              </button>
            </div>
            {unit === 'days' && monthKey <= thisMonth && (
              <button className="text-button" onClick={selectWholeMonth}>
                Whole month
              </button>
            )}
          </div>
        )}
        {byMonths ? (
          <YearGrid
            year={month.getFullYear()}
            picked={range}
            lastMonth={thisMonth}
            gridProps={gridProps}
          />
        ) : hindsight ? (
          <MonthGrid month={month} selecting picked={range} gridProps={gridProps} />
        ) : (
          <MonthGrid
            month={month}
            picked={{ start: selectedDay, end: selectedDay }}
            onSelect={setSelectedDay}
          />
        )}
        <p className="muted">
          {hindsight
            ? `Drag across ${unit}, or tap the first and last.`
            : 'Darker means worse. Stripes are from memory. Dots are doses taken.'}
        </p>
        {!hindsight && (
          <div className="legend">
            {legendLabels.map((l) => (
              <span key={l.id}>
                <i style={{ background: l.color }} />
                {l.name}
              </span>
            ))}
          </div>
        )}
        <div className="actions">
          <button
            className={hindsight ? 'button primary' : 'button'}
            onClick={toggleHindsight}
          >
            {hindsight ? 'Done looking back' : 'Hindsight: fill in the past'}
          </button>
        </div>
      </section>
      {!hindsight && <DayDetails day={selectedDay} />}
      {hindsight && days && (
        <HindsightForm start={days.start} end={days.end} onClose={clear} />
      )}
    </div>
  );
}
