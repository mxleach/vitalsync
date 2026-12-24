import { useCallback, useEffect, useRef, useState } from 'react';
import { SharedTracker, useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import { reducer } from '@/lib/reducer';
import { withDefaults } from '@/lib/storage';
import { findChanges } from '@/lib/sync';
import AlertRules from './AlertRules';
import Calendar from './Calendar';
import DeviceNotifications from './DeviceNotifications';
import ShareBack from './ShareBack';

const REFRESH_MS = 60_000;

function readLog({ name, canEdit, settings, ...records }) {
  // Someone who never saved a setting has no captions to send.
  const chosen = Object.fromEntries(
    Object.entries(settings).filter(([, value]) => value),
  );
  return { name, canEdit, state: withDefaults({ ...records, settings: chosen }) };
}

// Someone else's calendar. The server only sends what they chose to share.
export default function SharedLog({ share }) {
  const { notify } = useTracker();
  const [log, setLog] = useState(null);
  const [showAlerts, setShowAlerts] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(null);
  const savesInFlight = useRef(0);

  const show = useCallback((next) => {
    latest.current = next;
    setLog(next);
  }, []);

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const next = readLog(await api.getSharedLog(share.id));
      // An answer from before a save would briefly undo what's on screen.
      if (savesInFlight.current > 0) return;
      show(next);
      setError('');
    } catch (problem) {
      setError(problem.message);
      if (problem.status === 404) show(null);
    }
  }, [share.id, show]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', load);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [load]);

  // Shows the change right away, then reloads to pick up what the server recorded.
  async function dispatch(action) {
    const { state } = latest.current;
    const next = reducer(state, action);
    show({ ...latest.current, state: next });
    savesInFlight.current += 1;
    try {
      await api.saveSharedLog(share.id, findChanges(state, next));
    } catch (problem) {
      show({ ...latest.current, state });
      notify(`That didn’t save. ${problem.message}`);
    } finally {
      savesInFlight.current -= 1;
    }
    load();
  }

  if (!log) return <p className="loading">{error || `Getting ${share.name}’s log…`}</p>;

  return (
    <>
      <p className="muted" role="status">
        {error ||
          (log.canEdit
            ? `This is ${log.name}’s log. Anything you add or change shows your name.`
            : `This is ${log.name}’s log. You can look, but not change anything.`)}
      </p>
      <div className="actions shared-actions">
        <button
          className="text-button"
          aria-expanded={showAlerts}
          onClick={() => setShowAlerts(!showAlerts)}
        >
          {showAlerts ? 'Hide notifications' : 'Choose notifications'}
        </button>
        <ShareBack share={share} />
      </div>
      {showAlerts && (
        <section className="inset">
          <DeviceNotifications />
          <AlertRules share={share} />
        </section>
      )}
      <SharedTracker state={log.state} dispatch={dispatch} canEdit={log.canEdit}>
        <Calendar />
      </SharedTracker>
    </>
  );
}
