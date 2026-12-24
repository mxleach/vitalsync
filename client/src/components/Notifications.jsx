import { useEffect, useState } from 'react';
import { useShares } from '@/hooks/useShares';
import { useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import AlertRules from './AlertRules';
import DeviceNotifications from './DeviceNotifications';

const CHOICES = [
  { id: 'medicines', name: 'Medicines when they’re due' },
  { id: 'checkIns', name: 'Check-ins I’ve set up' },
  { id: 'helpers', name: 'When someone adds to or changes my log' },
];

function Choice({ id, name, value, onChange }) {
  return (
    <label className="checkbox">
      <input
        type="checkbox"
        checked={value[id]}
        onChange={(e) => onChange({ [id]: e.target.checked })}
      />
      {name}
    </label>
  );
}

export default function Notifications() {
  const { sharedWithMe } = useShares();
  const { notify } = useTracker();
  const [choices, setChoices] = useState(null);

  useEffect(() => {
    api
      .getNotifications()
      .then((settings) => setChoices(settings.choices))
      .catch(() => {}); // DeviceNotifications already says when they're offline
  }, []);

  async function change(changes) {
    setChoices({ ...choices, ...changes });
    try {
      await api.saveNotifications(changes);
    } catch (problem) {
      setChoices(choices);
      notify(`That didn’t save. ${problem.message}`);
    }
  }

  return (
    <>
      <DeviceNotifications />
      {choices && (
        <>
          <h3>From my own log</h3>
          <p className="muted">
            Only you get these. People you share with choose their own.
          </p>
          {CHOICES.map((choice) => (
            <Choice key={choice.id} {...choice} value={choices} onChange={change} />
          ))}
          <h3>Privacy</h3>
          <Choice
            id="hideDetails"
            name="Hide details on my lock screen"
            value={choices}
            onChange={change}
          />
        </>
      )}
      {sharedWithMe.map((share) => (
        <AlertRules key={share.id} share={share} />
      ))}
    </>
  );
}
