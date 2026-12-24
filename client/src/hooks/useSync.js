import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { emptyState } from '@/lib/sampleData';
import {
  clearGuestState,
  loadCache,
  loadGuestState,
  saveCache,
  withDefaults,
} from '@/lib/storage';
import { applyChanges, findChanges, hasChanges, NOTHING_SAVED } from '@/lib/sync';

const SAVE_DELAY = 600;
const RETRY_DELAY = 10_000;

const fromServer = ({ preferences, ...records }) =>
  withDefaults({ ...records, ...preferences });

// Keeps a signed-in person's entries matched with the server. Changes show at once and are
// saved in the background, so logging still works with no signal.
export function useSync({ state, dispatch, user }) {
  const { expire } = useAuth();
  const [status, setStatus] = useState('loading');
  const latest = useRef(state); // what's on screen
  const synced = useRef(null); // what the server last confirmed
  const isBusy = useRef(false);
  const changedWhileBusy = useRef(false);
  const start = useRef(null); // always the newest sync()
  const userId = user?.id;

  useEffect(() => {
    latest.current = state;
    if (state && synced.current) saveCache(userId, { state, synced: synced.current });
  }, [state, userId]);

  const push = useCallback(async () => {
    const snapshot = latest.current;
    const changes = findChanges(synced.current, snapshot);
    if (hasChanges(changes)) await api.saveChanges(changes);
    synced.current = snapshot;
    saveCache(userId, { state: latest.current, synced: snapshot });
  }, [userId]);

  const pull = useCallback(async () => {
    const saved = await api.getTracker();
    const isNewAccount = !saved.preferences;

    if (isNewAccount && !latest.current) {
      // First time in: bring along whatever was logged before signing up.
      const guest = loadGuestState();
      const start = guest.isSample ? emptyState() : guest;
      synced.current = NOTHING_SAVED;
      latest.current = start;
      dispatch({ type: 'loaded', state: start });
      await push();
      clearGuestState();
      return;
    }

    const remote = fromServer(saved);
    // Anything logged while the request was in flight goes back on top.
    const pending = latest.current && findChanges(synced.current, latest.current);
    synced.current = remote;
    dispatch({ type: 'loaded', state: pending ? applyChanges(remote, pending) : remote });
  }, [dispatch, push]);

  const sync = useCallback(
    async ({ refresh = false } = {}) => {
      if (isBusy.current) {
        changedWhileBusy.current = true;
        return;
      }
      isBusy.current = true;
      try {
        if (latest.current) await push();
        if (refresh || !latest.current) await pull();
        setStatus('saved');
      } catch (error) {
        if (error.status === 401) expire();
        else setStatus(error.isOffline ? 'offline' : 'failed');
      } finally {
        isBusy.current = false;
      }
      if (changedWhileBusy.current) {
        changedWhileBusy.current = false;
        setTimeout(() => start.current(), SAVE_DELAY);
      }
    },
    [push, pull, expire],
  );

  useEffect(() => {
    start.current = sync;
  }, [sync]);

  // Open from the cache right away, then catch up with the server.
  useEffect(() => {
    if (!userId) return;
    const cache = loadCache(userId);
    if (cache) {
      synced.current = cache.synced;
      latest.current = withDefaults(cache.state);
      dispatch({ type: 'loaded', state: latest.current });
    }
    start.current({ refresh: true });
  }, [userId, dispatch]);

  useEffect(() => {
    if (
      !userId ||
      !state ||
      !synced.current ||
      !hasChanges(findChanges(synced.current, state))
    )
      return;
    const timer = setTimeout(() => start.current(), SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [state, status, userId]);

  useEffect(() => {
    if (!userId) return;
    const refresh = () =>
      document.visibilityState === 'visible' && start.current({ refresh: true });
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    const retry = status === 'offline' ? setInterval(refresh, RETRY_DELAY) : null;
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
      clearInterval(retry);
    };
  }, [userId, status]);

  return { status, sync };
}
