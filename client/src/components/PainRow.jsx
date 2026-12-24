import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { isPainFree } from '@/lib/severity';
import { formatTime } from '@/lib/time';
import PainForm from './PainForm';
import Swatch from './Swatch';
import Credits from './Credits';

export default function PainRow({ entry }) {
  const { dispatch, notify, isReadOnly } = useTracker();
  const { labelFor } = useLabels();
  const { canDelete } = useCredits();
  const [editing, setEditing] = useState(false);
  const label = labelFor(entry.labelId);

  function save(changes) {
    dispatch({ type: 'painChanged', id: entry.id, changes });
    notify('Entry updated');
    setEditing(false);
  }

  return (
    <li>
      <div className="row">
        <Swatch color={label.color} level={entry.level} />
        <div>
          <strong>{isPainFree(entry) ? 'No pain' : label.name}</strong>
          <small>
            {formatTime(entry.at)}
            {entry.fromMemory && ', from memory'}
          </small>
          {entry.helped && (
            <p className="note">
              <b>Helped:</b> {entry.helped}
            </p>
          )}
          {entry.worsened && (
            <p className="note">
              <b>Worse:</b> {entry.worsened}
            </p>
          )}
          {entry.note && <p className="note">{entry.note}</p>}
          <Credits entry={entry} />
        </div>
        {!isReadOnly && (
          <button className="text-button" onClick={() => setEditing(!editing)}>
            {editing ? 'Close' : 'Edit'}
          </button>
        )}
      </div>
      {editing && (
        <PainForm
          entry={entry}
          onSubmit={save}
          onCancel={() => setEditing(false)}
          onDelete={
            canDelete(entry)
              ? () => dispatch({ type: 'painDeleted', id: entry.id })
              : undefined
          }
        />
      )}
    </li>
  );
}
