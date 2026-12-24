import { useShares } from '@/hooks/useShares';

// Picks who to notify about this one entry, whatever they've asked to hear about.
export default function TellPeople({ value, onChange }) {
  const people = useShares().sharedByMe.filter((share) => share.name);
  if (people.length === 0) return null;
  const waiting = people.filter((share) => !share.canReach);

  const toggle = (id) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="tell-people">
      <h3>Let someone know?</h3>
      <div className="label-picker">
        {people.map(({ id, name, canReach }) => (
          <button
            type="button"
            key={id}
            disabled={!canReach}
            aria-pressed={value.includes(id)}
            onClick={() => toggle(id)}
          >
            {name}
          </button>
        ))}
      </div>
      {waiting.length > 0 && (
        <p className="muted">
          {waiting.map((share) => share.name).join(', ')}{' '}
          {waiting.length === 1 ? 'hasn’t' : 'haven’t'} turned on notifications.
        </p>
      )}
    </div>
  );
}
