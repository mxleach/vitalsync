import { useEffect, useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import { pushStatus, turnOffPush, turnOnPush } from '@/lib/push';

const PROBLEMS = {
  needsHomeScreen:
    'On an iPhone, add VitalSync to your Home Screen first: tap Share, then Add to Home Screen. Open it from there and come back to this page.',
  blocked:
    'Notifications are blocked for VitalSync. Allow them in your phone or browser settings, then come back.',
  unsupported: 'This browser can’t show notifications.',
};

export default function DeviceNotifications() {
  const { notify } = useTracker();
  const [status, setStatus] = useState(null);
  const [publicKey, setPublicKey] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    // The key has to be ready before the tap, or iPhones forget there was one.
    Promise.all([pushStatus(), api.getNotifications()])
      .then(([current, settings]) => {
        setStatus(current);
        setPublicKey(settings.publicKey);
      })
      .catch(() => setStatus('offline'));
  }, []);

  async function run(action, message) {
    setIsBusy(true);
    try {
      await action();
      if (message) notify(message);
    } catch (problem) {
      notify(problem.message);
    }
    setStatus(await pushStatus());
    setIsBusy(false);
  }

  if (!status) return null;
  if (status === 'offline')
    return <p className="muted">You’re offline, so notifications can’t be changed.</p>;
  if (PROBLEMS[status]) return <p className="muted">{PROBLEMS[status]}</p>;
  if (status === 'off') {
    return (
      <div className="actions">
        <button
          type="button"
          className="button primary"
          disabled={isBusy}
          onClick={() => run(() => turnOnPush(publicKey))}
        >
          Turn on notifications here
        </button>
      </div>
    );
  }
  return (
    <>
      <p>Notifications are on for this device.</p>
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={isBusy}
          onClick={() =>
            run(api.testNotification, 'Sent. It should show up in a moment.')
          }
        >
          Send a test
        </button>
        <button
          type="button"
          className="text-button"
          disabled={isBusy}
          onClick={() => run(turnOffPush)}
        >
          Turn off here
        </button>
      </div>
    </>
  );
}
