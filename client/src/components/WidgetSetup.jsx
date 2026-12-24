import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import widgetSource from '../../../widget/vitalsync-widget.js?raw';
import CopyField from './CopyField';

const SCRIPTABLE = 'https://apps.apple.com/app/scriptable/id1405459188';

export default function WidgetSetup() {
  const { user, updateUser } = useAuth();
  const { notify } = useTracker();
  const [key, setKey] = useState('');
  // The script needs to know which site to read from, so fill that in for them.
  const script = widgetSource.replace(
    'https://YOUR-APP.onrender.com',
    window.location.origin,
  );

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
    <>
      <p className="muted">
        Totally optional, and the app works the same without it. It puts your last level
        and next medicine on your Home Screen, so you can see them without opening
        VitalSync. Setup takes about five minutes.
      </p>
      <ol className="steps-list">
        <li>
          On your iPhone, get{' '}
          <a href={SCRIPTABLE} target="_blank" rel="noreferrer">
            Scriptable
          </a>
          . It’s a free app that runs the widget.
        </li>
        <li>
          Copy the script, then paste it into a new script in Scriptable and name it
          VitalSync.
          <CopyField label="Script" value={script} />
        </li>
        <li>
          Make a key. It lets the widget read your summary, and nothing else. Treat it
          like a password.
          {key && <CopyField label="Copy it now, it’s only shown once" value={key} />}
          <div className="actions">
            <button className="button" onClick={create}>
              {user.hasWidget ? 'Make a new key' : 'Make a key'}
            </button>
            {user.hasWidget && (
              <button className="text-button" onClick={revoke}>
                Disconnect widget
              </button>
            )}
          </div>
          {user.hasWidget && !key && (
            <p className="muted">A new key replaces the one your widget uses now.</p>
          )}
        </li>
        <li>Run the script in Scriptable and paste the key when it asks.</li>
        <li>
          Press and hold your Home Screen, tap Edit, then Add Widget, and pick Scriptable.
          Press and hold the new widget, tap Edit Widget, and choose VitalSync as the
          script.
        </li>
      </ol>
    </>
  );
}
