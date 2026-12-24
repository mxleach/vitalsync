import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { averageLevel, formatDays, formatLevels } from '@/lib/periods';
import { dayKey } from '@/lib/time';
import { Field } from './Field';
import PeriodForm from './PeriodForm';
import Swatch from './Swatch';
import Credits from './Credits';

export default function PeriodRow({ period }) {
  const { dispatch, now, notify, isReadOnly } = useTracker();
  const { labelFor } = useLabels();
  const { canDelete } = useCredits();
  const [editing, setEditing] = useState(false);
  const [dates, setDates] = useState({ start: period.start, end: period.end });
  const label = labelFor(period.labelId);

  function save(changes) {
    dispatch({ type: 'periodChanged', id: period.id, changes: { ...changes, ...dates } });
    notify('Entry updated');
    setEditing(false);
  }

  return (
    <li>
      <div className="row">
        <Swatch
          color={label.color}
          level={averageLevel(period)}
          text={formatLevels(period)}
        />
        <div>
          <strong>{label.name}</strong>
          <small>{formatDays(period.start, period.end)}, from memory</small>
          {period.helped && (
            <p className="note">
              <b>Helped:</b> {period.helped}
            </p>
          )}
          {period.worsened && (
            <p className="note">
              <b>Worse:</b> {period.worsened}
            </p>
          )}
          {period.note && <p className="note">{period.note}</p>}
          <Credits entry={period} />
        </div>
        {!isReadOnly && (
          <button className="text-button" onClick={() => setEditing(!editing)}>
            {editing ? 'Close' : 'Edit'}
          </button>
        )}
      </div>
      {editing && (
        <PeriodForm
          period={period}
          onSubmit={save}
          onCancel={() => setEditing(false)}
          onDelete={
            canDelete(period)
              ? () => dispatch({ type: 'periodDeleted', id: period.id })
              : undefined
          }
        >
          <div className="field-grid">
            <Field label="From">
              <input
                id="period-start"
                type="date"
                required
                max={dates.end}
                value={dates.start}
                onChange={(e) => setDates({ ...dates, start: e.target.value })}
              />
            </Field>
            <Field label="To">
              <input
                id="period-end"
                type="date"
                required
                min={dates.start}
                max={dayKey(now)}
                value={dates.end}
                onChange={(e) => setDates({ ...dates, end: e.target.value })}
              />
            </Field>
          </div>
        </PeriodForm>
      )}
    </li>
  );
}
