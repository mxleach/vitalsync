import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

const SharesContext = createContext(null);
const NONE = { sharedByMe: [], sharedWithMe: [] };

export function SharesProvider({ children }) {
  const { user } = useAuth();
  const [shares, setShares] = useState(NONE);
  const userId = user?.id;

  const refresh = useCallback(async () => {
    if (userId) setShares(await api.getShares());
  }, [userId]);

  useEffect(() => {
    // Sharing needs a connection. The rest of the app doesn't, so carry on without it.
    const load = () => refresh().catch(() => {});
    const loadIfVisible = () => document.visibilityState === 'visible' && load();
    load();
    document.addEventListener('visibilitychange', loadIfVisible);
    return () => document.removeEventListener('visibilitychange', loadIfVisible);
  }, [refresh]);

  return <SharesContext value={{ ...shares, refresh }}>{children}</SharesContext>;
}

export const useShares = () => useContext(SharesContext);
