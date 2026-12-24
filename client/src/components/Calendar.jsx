import { useState } from 'react';
import { useRangeSelection } from '@/hooks/useRangeSelection';
import { useTracker } from '@/hooks/useTracker';
import { daysInMonths } from '@/lib/periods';
import { dayKey, timestampFor } from '@/lib/time';
import DayDetails from './DayDetails';
import HindsightForm from './HindsightForm';
import CalendarKey from './CalendarKey';
import MonthGrid from './MonthGrid';
import YearGrid from './YearGrid';

export default function Calendar({ startDay }) {
  const { state, now, isReadOnly } = useTracker();
  const [only, setOnly] = useState(null); // one label, or null for all of them
  const today = dayKey(now);
  const thisMonth = today.slice(0, 7);
  const [selectedDay, setSelectedDay] = useState(startDay ?? today);
  const [month, setMonth] = useState(
    () => new Date(timestampFor(`${selectedDay.slice(0, 7)}-01`, '00:00')),
  );
  const [hindsight, setHindsight] = useState(false);
  const [unit, setUnit] = useState('days');
  const { range, clear, select, gridProps } = useRangeSelection({
    max: unit === 'days' ? today : thisMonth,
  });

  const byMonths = hindsight && unit === 'months';
  const monthKey = dayKey(month).slice(0, 7);
  const days = range && (byMonths ? daysInMonths(range.start, range.end, today) : range);
  // Only what's in this month, so the key never lists things that aren't on screen.
  const inMonth = {
    pain: state.painEntries.filter((e) => dayKey(e.at).startsWith(monthKey)),
    periods: state.periods.filter(
      (p) => p.start.slice(0, 7) <= monthKey && monthKey <= p.end.slice(0, 7),
    ),
    events: state.events.filter(
      (e) => e.start.slice(0, 7) <= monthKey && monthKey <= e.end.slice(0, 7),
    ),
    doses: state.doses.filter(
      (d) => d.status === 'taken' && dayKey(d.takenAt).startsWith(monthKey),
    ),
  };
  const usedIds = new Set([...inMonth.pain, ...inMonth.periods].map((e) => e.labelId));
  const usedLabels = state.labels.filter((l) => usedIds.has(l.id));
  const shownLabel = usedIds.has(only) ? only : null;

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
            only={shownLabel}
            picked={{ start: selectedDay, end: selectedDay }}
            onSelect={setSelectedDay}
          />
        )}
        {hindsight ? (
          <p className="muted">Drag across {unit}, or tap the first and last.</p>
        ) : (
          <CalendarKey
            labels={usedLabels}
            only={shownLabel}
            onPick={setOnly}
            hasStrips={
              new Set(inMonth.pain.map((e) => dayKey(e.at))).size < inMonth.pain.length
            }
            hasMedicines={inMonth.doses.length > 0}
            hasHindsight={
              inMonth.periods.length > 0 || inMonth.pain.some((e) => e.fromMemory)
            }
            hasEvents={inMonth.events.length > 0}
          />
        )}
        {!isReadOnly && (
          <div className="actions">
            <button
              className={hindsight ? 'button primary' : 'button'}
              onClick={toggleHindsight}
            >
              {hindsight ? 'Done looking back' : 'Hindsight: fill in the past'}
            </button>
          </div>
        )}
      </section>
      {!hindsight && <DayDetails key={selectedDay} day={selectedDay} only={shownLabel} />}
      {hindsight && days && (
        <HindsightForm
          key={`${days.start}-${days.end}`}
          start={days.start}
          end={days.end}
          onClose={clear}
        />
      )}
    </div>
  );
}
