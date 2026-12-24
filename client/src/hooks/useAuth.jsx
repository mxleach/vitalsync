import { createContext, useContext, useEffect, useState } from 'react';
import { api, LOCAL_ONLY } from '@/lib/api';
import { turnOffPush } from '@/lib/push';
import { clearCache, loadLastUser, saveLastUser } from '@/lib/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [emailLinkResult, setEmailLinkResult] = useState('');
  const [confirmToken] = useState(() =>
    new URLSearchParams(window.location.search).get('confirm'),
  );
  const [isReady, setIsReady] = useState(LOCAL_ONLY);

  function changeUser(next) {
    saveLastUser(next);
    setUser(next);
  }

  useEffect(() => {
    if (LOCAL_ONLY) return;
    async function start() {
      if (confirmToken) {
        await api
          .confirmEmail(confirmToken)
          .then(() => setEmailLinkResult('Your email is confirmed. Thanks!'))
          .catch((error) => setEmailLinkResult(error.message));
      }
      return api.me();
    }

    start()
      .then(({ user: current }) => changeUser(current))
      // Only a 401 means logged out. For anything else, like no signal or a server that's
      // still waking up, carry on as whoever used this browser last.
      .catch((error) =>
        error.status === 401 ? changeUser(null) : setUser(loadLastUser()),
      )
      .finally(() => setIsReady(true));
  }, [confirmToken]);

  async function signUp(credentials) {
    changeUser((await api.signUp(credentials)).user);
  }

  async function logIn(credentials) {
    changeUser((await api.logIn(credentials)).user);
  }

  async function logOut() {
    // Otherwise the next person on this device would keep getting their notifications.
    await turnOffPush().catch(() => {});
    await api.logOut();
    clearCache(user.id);
    changeUser(null);
  }

  async function deleteAccount(password) {
    await api.deleteAccount(password);
    clearCache(user.id);
    changeUser(null);
  }

  // The session ran out. The cache stays, so unsynced changes go up at the next login.
  const expire = () => changeUser(null);
  const updateUser = (changes) => changeUser({ ...user, ...changes });

  if (!isReady) return <p className="loading">Loading VitalSync…</p>;
  return (
    <AuthContext
      value={{
        user,
        emailLinkResult,
        signUp,
        logIn,
        logOut,
        deleteAccount,
        expire,
        updateUser,
      }}
    >
      {children}
    </AuthContext>
  );
}

export const useAuth = () => useContext(AuthContext);
