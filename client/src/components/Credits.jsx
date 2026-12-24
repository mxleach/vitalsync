import { useCredits } from '@/hooks/useCredits';
import { formatTime } from '@/lib/time';

const formatWhen = (at) =>
  `${new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${formatTime(at)}`;

export default function Credits({ entry: { addedBy, editedBy } }) {
  const { nameOf } = useCredits();
  const lines = [
    addedBy && `Added by ${nameOf(addedBy)} ${formatWhen(addedBy.at)}`,
    editedBy && `Edited by ${nameOf(editedBy)} ${formatWhen(editedBy.at)}`,
  ].filter(Boolean);
  return lines.map((line) => (
    <small className="credit" key={line}>
      {line}
    </small>
  ));
}
