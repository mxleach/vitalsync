import { useState } from 'react';
import { useShares } from '@/hooks/useShares';
import { useTracker } from '@/hooks/useTracker';
import { NEW_RULE, RULE_KINDS } from '@/lib/alertRules';
import { api } from '@/lib/api';
import { MAX_LEVEL } from '@/lib/severity';

const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, level) => level);
const HOURS = [1, 2, 3, 4, 6, 8, 12];

function Rule({ rule, share, onChange, onRemove }) {
  const isPain = rule.kind === 'painAtLeast' || rule.kind === 'painAtMost';
  const { needs } = RULE_KINDS.find((k) => k.kind === rule.kind);
  const change = (changes) => onChange({ ...rule, ...changes });

  return (
    <li className="alert-rule">
      <select
        aria-label="Notify me when"
        value={rule.kind}
        onChange={(e) => change({ kind: e.target.value })}
      >
        {RULE_KINDS.map((k) => (
          <option key={k.kind} value={k.kind} disabled={k.needs && !share[k.needs]}>
            {k.name}
          </option>
        ))}
      </select>
      {isPain && (
        <>
          <select
            aria-label="Level"
            value={rule.level}
            onChange={(e) => change({ level: Number(e.target.value) })}
          >
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
          <select
            aria-label="Label"
            value={rule.labelId ?? ''}
            onChange={(e) => change({ labelId: e.target.value || null })}
          >
            <option value="">for anything</option>
            {share.labels.map((l) => (
              <option key={l.id} value={l.id}>
                for {l.name}
              </option>
            ))}
          </select>
        </>
      )}
      {rule.kind === 'nothingLogged' && (
        <input
          type="time"
          aria-label="Time"
          value={rule.time}
          onChange={(e) => e.target.value && change({ time: e.target.value })}
        />
      )}
      {rule.kind === 'medicineMissed' && (
        <select
          aria-label="Hours late"
          value={rule.hours}
          onChange={(e) => change({ hours: Number(e.target.value) })}
        >
          {HOURS.map((hours) => (
            <option key={hours} value={hours}>
              {hours === 1 ? '1 hour' : `${hours} hours`}
            </option>
          ))}
        </select>
      )}
      <button type="button" className="text-button" onClick={onRemove}>
        Remove
      </button>
      {rule.kind === 'nothingLogged' && <small>On {share.name}’s clock.</small>}
      {needs && !share[needs] && (
        <small>Paused, because {share.name} isn’t sharing this right now.</small>
      )}
    </li>
  );
}

export default function AlertRules({ share }) {
  const { refresh } = useShares();
  const { notify } = useTracker();
  const [rules, setRules] = useState(share.rules);
  const [allowsMessages, setAllowsMessages] = useState(share.allowsMessages);

  async function save(next, messages = allowsMessages) {
    setRules(next);
    setAllowsMessages(messages);
    try {
      await api.saveRules(share.id, { rules: next, allowsMessages: messages });
      await refresh();
    } catch (problem) {
      setRules(rules);
      setAllowsMessages(allowsMessages);
      notify(`That didn’t save. ${problem.message}`);
    }
  }

  return (
    <div className="alert-rules">
      <h3>Notify me about {share.name} when</h3>
      {rules.length === 0 && (
        <p className="muted">
          You won’t get anything until you add one. You could pick only when pain is 8 or
          higher, only for a 10, or only when nothing’s been logged by 8 PM.
        </p>
      )}
      <ul>
        {rules.map((rule, index) => (
          <Rule
            key={index}
            rule={rule}
            share={share}
            onChange={(next) => save(rules.map((r, i) => (i === index ? next : r)))}
            onRemove={() => save(rules.filter((_, i) => i !== index))}
          />
        ))}
      </ul>
      <div className="actions">
        <button
          type="button"
          className="button"
          onClick={() => save([...rules, NEW_RULE])}
        >
          Add a notification
        </button>
      </div>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={allowsMessages}
          onChange={(e) => save(rules, e.target.checked)}
        />
        {share.name} can choose to let me know about something
      </label>
    </div>
  );
}
