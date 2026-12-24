import { useTracker } from '@/hooks/useTracker';
import { levelShade } from '@/lib/color';
import { MAX_LEVEL } from '@/lib/severity';

const SCALE = Array.from({ length: MAX_LEVEL + 1 }, (_, level) => levelShade(level));

export default function CalendarKey({
  labels,
  only,
  onPick,
  hasMedicines,
  hasHindsight,
  hasStrips,
  hasEvents,
}) {
  const { colorBy } = useTracker().state.settings;
  return (
    <div className="calendar-key">
      {labels.length > 0 && (
        <div className="label-picker" role="group" aria-label="Show">
          {labels.length > 1 && (
            <button aria-pressed={!only} onClick={() => onPick(null)}>
              All
            </button>
          )}
          {labels.map((l) => (
            <button
              key={l.id}
              aria-pressed={l.id === only || labels.length === 1}
              onClick={() => onPick(l.id)}
            >
              <i style={{ background: l.color }} />
              {l.name}
            </button>
          ))}
        </div>
      )}
      <div className="legend">
        {colorBy === 'label' ? (
          <span>Darker means worse</span>
        ) : (
          <span>
            No pain
            <i
              className="scale"
              style={{ background: `linear-gradient(90deg, ${SCALE.join(', ')})` }}
            />
            Worst
          </span>
        )}
        {hasStrips && (
          <span>
            <i className="day-strip">
              {[8, 5, 2].map((level) => (
                <i key={level} style={{ background: levelShade(level) }} />
              ))}
            </i>
            Each log that day, in order
          </span>
        )}
        {hasEvents && (
          <span>
            <b aria-hidden="true">★</b>
            Special event
          </span>
        )}
        {hasMedicines && (
          <span>
            <i className="pill" />
            Medicine taken
          </span>
        )}
        {hasHindsight && (
          <span>
            <i className="stripes" />
            Added from memory
          </span>
        )}
      </div>
    </div>
  );
}
