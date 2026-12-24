import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { Field } from './Field';
import LabelPicker from './LabelPicker';
import LevelGuide from './LevelGuide';
import SeverityBar from './SeverityBar';

export default function PeriodForm({
  period,
  children,
  footer,
  onSubmit,
  onCancel,
  onDelete,
}) {
  const { labelFor } = useLabels();
  const [isRange, setIsRange] = useState(period.low !== period.high);
  const [low, setLow] = useState(period.low);
  const [high, setHigh] = useState(period.high);
  const [labelId, setLabelId] = useState(period.labelId);
  const [note, setNote] = useState(period.note);
  const [helped, setHelped] = useState(period.helped ?? '');
  const [worsened, setWorsened] = useState(period.worsened ?? '');
  const { name, color } = labelFor(labelId);

  function setAverage(level) {
    setLow(level);
    setHigh(level);
  }

  // Each end pushes the other along, so lowest never passes highest.
  function changeLow(level) {
    setLow(level);
    setHigh((current) => Math.max(current, level));
  }

  function changeHigh(level) {
    setHigh(level);
    setLow((current) => Math.min(current, level));
  }

  function submit(e) {
    e.preventDefault();
    onSubmit({
      low,
      high: isRange ? high : low,
      labelId,
      note: note.trim(),
      helped: helped.trim(),
      worsened: worsened.trim(),
    });
  }

  return (
    <form className="inset" onSubmit={submit}>
      {children}
      <div className="choices">
        <button
          type="button"
          aria-pressed={!isRange}
          onClick={() => {
            setIsRange(false);
            setAverage(low);
          }}
        >
          Average
        </button>
        <button type="button" aria-pressed={isRange} onClick={() => setIsRange(true)}>
          Range
        </button>
      </div>
      {isRange ? (
        <>
          <SeverityBar
            compact
            label="Lowest"
            color={color}
            value={low}
            caption="Lowest"
            onChange={changeLow}
          />
          <SeverityBar
            compact
            label="Highest"
            color={color}
            value={high}
            caption="Highest"
            onChange={changeHigh}
          />
        </>
      ) : (
        <>
          <SeverityBar
            compact
            label="Average"
            color={color}
            value={low}
            caption={name}
            onChange={setAverage}
          />
          <LevelGuide color={color} value={low} onChange={setAverage} />
        </>
      )}
      <LabelPicker value={labelId} include={period.labelId} onChange={setLabelId} />
      <Field label="What helped?">
        <textarea
          id="period-helped"
          rows="2"
          placeholder="Medicine, rest, food, anything"
          value={helped}
          onChange={(e) => setHelped(e.target.value)}
        />
      </Field>
      <Field label="What made it worse?">
        <textarea
          id="period-worsened"
          rows="2"
          value={worsened}
          onChange={(e) => setWorsened(e.target.value)}
        />
      </Field>
      <Field label="Anything else">
        <textarea
          id="period-note"
          rows="2"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      {footer}
      <div className="actions">
        <button className="button primary">Save</button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
        {onDelete && (
          <button type="button" className="text-button" onClick={onDelete}>
            Delete entry
          </button>
        )}
      </div>
    </form>
  );
}
