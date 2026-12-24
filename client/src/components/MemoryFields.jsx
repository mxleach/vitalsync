import { Field } from './Field';

// Shown when an entry is for a day that's already over.
export default function MemoryFields({ value, onChange }) {
  return (
    <>
      <label className="checkbox">
        <input
          id="pain-from-memory"
          type="checkbox"
          checked={value.fromMemory}
          onChange={(e) => onChange({ fromMemory: e.target.checked })}
        />
        Filling this in from memory
      </label>
      {value.fromMemory && (
        <>
          <Field label="What helped?">
            <input
              id="pain-helped"
              placeholder="Optional"
              maxLength="2000"
              value={value.helped}
              onChange={(e) => onChange({ helped: e.target.value })}
            />
          </Field>
          <Field label="What made it worse?">
            <input
              id="pain-worsened"
              placeholder="Optional"
              maxLength="2000"
              value={value.worsened}
              onChange={(e) => onChange({ worsened: e.target.value })}
            />
          </Field>
        </>
      )}
    </>
  );
}
