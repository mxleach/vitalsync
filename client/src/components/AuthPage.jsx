import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTracker } from '@/hooks/useTracker';
import { Field } from './Field';

const MIN_PASSWORD = 8;

export default function AuthPage() {
  const { signUp, logIn } = useAuth();
  const { state } = useTracker();
  const [isNew, setIsNew] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      // On success the whole app remounts for the new user, so there's nothing to reset.
      await (isNew ? signUp({ name, email, password }) : logIn({ email, password }));
    } catch (problem) {
      setError(problem.message);
      setIsSending(false);
    }
  }

  return (
    <section className="auth">
      <h1>{isNew ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted">
        {isNew
          ? `See your entries on every device.${state.isSample ? '' : ' What you’ve logged here comes with you.'}`
          : 'Log in to pick up where you left off.'}
      </p>
      <form onSubmit={submit}>
        {isNew && (
          <Field label="Name">
            <input
              id="auth-name"
              autoComplete="name"
              required
              maxLength="80"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        )}
        <Field label="Email">
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password">
          <input
            id="auth-password"
            type="password"
            autoComplete={isNew ? 'new-password' : 'current-password'}
            required
            minLength={isNew ? MIN_PASSWORD : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {isNew && <p className="muted">At least {MIN_PASSWORD} characters.</p>}
        {error && (
          <p className="warning" role="alert">
            {error}
          </p>
        )}
        <button className="button primary" disabled={isSending}>
          {isSending ? 'One moment…' : isNew ? 'Create account' : 'Log in'}
        </button>
      </form>
      <button
        className="text-button"
        onClick={() => {
          setIsNew(!isNew);
          setError('');
        }}
      >
        {isNew ? 'I already have an account' : 'I need an account'}
      </button>
    </section>
  );
}
