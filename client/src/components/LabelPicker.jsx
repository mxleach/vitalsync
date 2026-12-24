import { useTracker } from '@/hooks/useTracker';

// `include` keeps a deleted label available while editing an entry that still uses it.
export default function LabelPicker({ value, include, onChange }) {
  const { state } = useTracker();
  return (
    <div className="label-picker">
      {state.labels
        .filter((l) => !l.archived || l.id === include)
        .map((l) => (
          <button
            type="button"
            key={l.id}
            aria-pressed={l.id === value}
            onClick={() => onChange(l.id)}
          >
            <i style={{ background: l.color }} />
            {l.name}
          </button>
        ))}
    </div>
  );
}
