import { useTracker } from '@/hooks/useTracker';
import { CAPTION_SETS } from '@/lib/severity';

export default function CaptionSetPicker() {
  const { state, dispatch } = useTracker();
  return (
    <div className="choices">
      {Object.entries(CAPTION_SETS).map(([id, { name }]) => (
        <button
          type="button"
          key={id}
          aria-pressed={state.settings.captionSet === id}
          onClick={() =>
            dispatch({ type: 'settingsChanged', changes: { captionSet: id } })
          }
        >
          {name}
        </button>
      ))}
    </div>
  );
}
