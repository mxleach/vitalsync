import { useState } from 'react';
import { useLabels } from '@/hooks/useLabels';
import { useTracker } from '@/hooks/useTracker';
import { formatTime } from '@/lib/time';
import PainForm from './PainForm';
import Swatch from './Swatch';

export default function PainRow({ entry }) {
  const { dispatch, notify } = useTracker();
  const { labelFor } = useLabels();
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
          <strong>{label.name}</strong>
          <small>{formatTime(entry.at)}</small>
          {entry.note && <p className="note">{entry.note}</p>}
        </div>
        <button className="text-button" onClick={() => setEditing(!editing)}>
          {editing ? 'Close' : 'Edit'}
        </button>
      </div>
      {editing && (
        <PainForm
          entry={entry}
          onSubmit={save}
          onCancel={() => setEditing(false)}
          onDelete={() => dispatch({ type: 'painDeleted', id: entry.id })}
        />
      )}
    </li>
  );
}
