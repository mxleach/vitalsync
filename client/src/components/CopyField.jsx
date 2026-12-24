import { useTracker } from '@/hooks/useTracker';
import { Field } from './Field';

export default function CopyField({ label, value }) {
  const { notify } = useTracker();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      notify('Copied');
    } catch {
      notify('Couldn’t copy. Press and hold the text instead.');
    }
  }

  return (
    <div className="copy-field">
      <Field label={label}>
        <input readOnly value={value} onFocus={(e) => e.target.select()} />
      </Field>
      <button type="button" className="button" onClick={copy}>
        Copy
      </button>
    </div>
  );
}
