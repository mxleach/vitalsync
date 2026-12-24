import { useState } from 'react';
import { useShares } from '@/hooks/useShares';
import { useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import CopyField from './CopyField';
import ShareBack from './ShareBack';

const PERMISSIONS = [
  { id: 'medicines', name: 'See medicines' },
  { id: 'notes', name: 'See notes and special events' },
  { id: 'edit', name: 'Add and edit entries' },
];

// The server follows the same rule: editing needs everything visible.
function withRule(changes) {
  if (changes.edit) return { medicines: true, notes: true, edit: true };
  const isHiding = changes.medicines === false || changes.notes === false;
  return isHiding ? { ...changes, edit: false } : changes;
}

function Permissions({ value, onChange }) {
  return PERMISSIONS.map(({ id, name }) => (
    <label className="checkbox" key={id}>
      <input
        type="checkbox"
        checked={value[id]}
        onChange={(e) => onChange(withRule({ [id]: e.target.checked }))}
      />
      {name}
    </label>
  ));
}

export default function Sharing({ onOpen }) {
  const { sharedByMe, sharedWithMe, refresh } = useShares();
  const { notify } = useTracker();
  const [permissions, setPermissions] = useState({
    medicines: true,
    notes: false,
    edit: false,
  });
  const [link, setLink] = useState('');

  async function run(action) {
    try {
      await action();
      await refresh();
    } catch (problem) {
      notify(problem.message);
    }
  }

  const invite = () =>
    run(async () => {
      const { token } = await api.createInvite(permissions);
      setLink(`${window.location.origin}/?invite=${token}`);
    });

  function remove(share) {
    if (!share.name) setLink('');
    run(() => api.removeShare(share.id));
  }

  return (
    <>
      <p className="muted">
        Let family or a friend see your calendar. They use their own login, and you decide
        what they can do.
      </p>
      <h3>Besides your pain levels, let them</h3>
      <Permissions
        value={permissions}
        onChange={(changes) => setPermissions({ ...permissions, ...changes })}
      />
      <p className="muted">
        Editing includes your medicines, notes and special events. Their name shows on
        anything they add or change, and they can only delete what they added.
      </p>
      <div className="actions">
        <button className="button primary" onClick={invite}>
          Make an invite link
        </button>
      </div>
      {link && (
        <CopyField
          label="Send this to one person. It works once, for 7 days."
          value={link}
        />
      )}
      {sharedByMe.length > 0 && (
        <>
          <h3>Who can see your log</h3>
          <ul>
            {sharedByMe.map((share) => (
              <li key={share.id}>
                <div className="row">
                  <strong>{share.name ?? 'Invite not used yet'}</strong>
                  <button className="text-button" onClick={() => remove(share)}>
                    {share.name ? 'Stop sharing' : 'Cancel'}
                  </button>
                </div>
                {share.name && (
                  <Permissions
                    value={share}
                    onChange={(changes) => run(() => api.updateShare(share.id, changes))}
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {sharedWithMe.length > 0 && (
        <>
          <h3>Shared with you</h3>
          <ul>
            {sharedWithMe.map((share) => (
              <li className="row" key={share.id}>
                <strong>{share.name}</strong>
                <span className="actions">
                  <button className="text-button" onClick={() => onOpen(share.id)}>
                    Open
                  </button>
                  <ShareBack share={share} />
                  <button className="text-button" onClick={() => remove(share)}>
                    Leave
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
