import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useSync } from '@/hooks/useSync';
import { reducer } from '@/lib/reducer';
import { loadGuestState, saveGuestState } from '@/lib/storage';

const TrackerContext = createContext(null);
const TICK_MS = 15_000;

// Remount this with a new key when the user changes, so nobody sees another person's entries.
export function TrackerProvider({ user, children }) {
  const [state, dispatch] = useReducer(reducer, null, () =>
    user ? null : loadGuestState(),
  );
  const [now, setNow] = useState(Date.now);
  const [toast, setToast] = useState('');
  const toastTimer = useRef();
  const { status: syncStatus, sync } = useSync({ state, dispatch, user });

  useEffect(() => {
    if (!user && state) saveGuestState(state);
  }, [state, user]);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [state]);

  const notify = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(''), 3000);
  }, []);

  if (!state) {
    return syncStatus === 'loading' ? (
      <p className="loading">
        Getting your entries. This can take a minute if the server was asleep.
      </p>
    ) : (
      <div className="loading">
        <p>Couldn’t reach the server.</p>
        <button className="button" onClick={() => sync()}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <TrackerContext value={{ state, dispatch, now, toast, notify, syncStatus, sync }}>
      {children}
    </TrackerContext>
  );
}

export function useTracker() {
  const tracker = useContext(TrackerContext);
  if (!tracker) throw new Error('useTracker must be used inside TrackerProvider');
  return tracker;
}
