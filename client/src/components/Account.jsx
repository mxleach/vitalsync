import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTracker } from '@/hooks/useTracker';
import { api, LOCAL_ONLY } from '@/lib/api';
import { Field } from './Field';

const SYNC_TEXT = {
  loading: 'Syncing…',
  saved: 'Everything is saved.',
  offline: 'Can’t reach the server. Changes are kept here and will save when it’s back.',
  failed: 'Some changes couldn’t be saved. Try again in a minute.',
};

function EditName({ onDone }) {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      updateUser((await api.rename(name)).user);
      onDone();
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <form className="inset" onSubmit={submit}>
      <Field label="Name">
        <input
          id="account-name"
          autoComplete="name"
          required
          maxLength="80"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      <button className="button primary">Save name</button>
    </form>
  );
}

function ChangePassword({ onDone }) {
  const { notify } = useTracker();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      await api.changePassword(form);
      notify('Password changed. Other devices were logged out.');
      onDone();
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <form className="inset" onSubmit={submit}>
      <Field label="Current password">
        <input
          type="password"
          autoComplete="current-password"
          required
          value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
        />
      </Field>
      <Field label="New password">
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength="8"
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
        />
      </Field>
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      <button className="button primary">Change password</button>
    </form>
  );
}

function DeleteAccount() {
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      await deleteAccount(password);
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <form className="inset" onSubmit={submit}>
      <p className="warning">
        This permanently deletes your account and every entry in it. It can’t be undone.
      </p>
      <Field label="Password">
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      <button className="button danger">Delete everything</button>
    </form>
  );
}

function WidgetKey() {
  const { user, updateUser } = useAuth();
  const { notify } = useTracker();
  const [key, setKey] = useState('');

  async function create() {
    try {
      setKey((await api.createWidgetKey()).token);
      updateUser({ hasWidget: true });
    } catch (problem) {
      notify(problem.message);
    }
  }

  async function revoke() {
    try {
      await api.revokeWidgetKey();
      setKey('');
      updateUser({ hasWidget: false });
      notify('Widget disconnected');
    } catch (problem) {
      notify(problem.message);
    }
  }

  return (
    <section>
      <h2>iPhone widget</h2>
      <p className="muted">
        Shows your last level and next medicine on the Home Screen. Setup steps are in the
        README. The key can only read that summary.
      </p>
      {key && (
        <Field label="Your widget key. Copy it now, it’s shown once.">
          <input readOnly value={key} onFocus={(e) => e.target.select()} />
        </Field>
      )}
      <div className="actions">
        <button className="button" onClick={create}>
          {user.hasWidget ? 'Make a new key' : 'Make a widget key'}
        </button>
        {user.hasWidget && (
          <button className="text-button" onClick={revoke}>
            Disconnect widget
          </button>
        )}
      </div>
    </section>
  );
}

export default function Account({ onSignUp }) {
  const { user, logOut } = useAuth();
  const { syncStatus, sync, notify } = useTracker();
  const [open, setOpen] = useState(null);
  const toggle = (name) => setOpen(open === name ? null : name);

  if (!user) {
    return (
      <section>
        <h2>Account</h2>
        <p className="muted">
          {LOCAL_ONLY
            ? 'This preview saves in this browser only. Accounts work once the app is deployed.'
            : 'You’re not logged in, so entries are saved in this browser only.'}
        </p>
        {!LOCAL_ONLY && (
          <div className="actions">
            <button className="button primary" onClick={onSignUp}>
              Create account or log in
            </button>
          </div>
        )}
      </section>
    );
  }

  async function leave() {
    await sync();
    if (syncStatus !== 'saved') return notify('Wait for your changes to save first');
    try {
      await logOut();
    } catch (problem) {
      notify(problem.message);
    }
  }

  return (
    <>
      <section>
        <h2>Account</h2>
        {user.name && (
          <p>
            <strong>{user.name}</strong>
          </p>
        )}
        <p>{user.email}</p>
        <p className="muted" role="status">
          {SYNC_TEXT[syncStatus]}
        </p>
        <div className="actions">
          <button className="button" onClick={leave}>
            Log out
          </button>
          {syncStatus !== 'saved' && (
            <button className="text-button" onClick={() => sync({ refresh: true })}>
              Sync now
            </button>
          )}
          <button className="text-button" onClick={() => toggle('name')}>
            {user.name ? 'Edit name' : 'Add your name'}
          </button>
          <button className="text-button" onClick={() => toggle('password')}>
            Change password
          </button>
          <button className="text-button" onClick={() => toggle('delete')}>
            Delete account
          </button>
        </div>
        {open === 'name' && <EditName onDone={() => setOpen(null)} />}
        {open === 'password' && <ChangePassword onDone={() => setOpen(null)} />}
        {open === 'delete' && <DeleteAccount />}
      </section>
      <WidgetKey />
    </>
  );
}
