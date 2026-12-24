import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useShares } from '@/hooks/useShares';
import { api } from '@/lib/api';
import AuthPage from './AuthPage';

export default function InvitePage({ token, onAccepted, onClose }) {
  const { user } = useAuth();
  const { refresh } = useShares();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getInvite(token)
      .then(setInvite)
      .catch((problem) => setError(problem.message));
  }, [token]);

  async function accept() {
    try {
      const { id } = await api.acceptInvite(token);
      await refresh();
      onAccepted(id);
    } catch (problem) {
      setError(problem.message);
    }
  }

  if (error) {
    return (
      <section className="auth">
        <h1>This invite didn’t work</h1>
        <p role="alert">{error}</p>
        <button className="button" onClick={onClose}>
          Go to VitalSync
        </button>
      </section>
    );
  }
  if (!invite) return <p className="loading">Opening your invite…</p>;
  const { name, canEdit } = invite;
  return (
    <>
      <section className="auth">
        <h1>{name} wants to share their log with you</h1>
        <p className="muted">
          {canEdit
            ? 'You’ll see their calendar and can add or change entries. Your name shows on anything you do.'
            : 'You’ll be able to look at their calendar, but not change it.'}{' '}
          They can’t see yours.
        </p>
        {user ? (
          <div className="actions">
            <button className="button primary" onClick={accept}>
              See {name}’s log
            </button>
            <button className="text-button" onClick={onClose}>
              Not now
            </button>
          </div>
        ) : (
          <p>Make an account or log in first.</p>
        )}
      </section>
      {!user && <AuthPage />}
    </>
  );
}
