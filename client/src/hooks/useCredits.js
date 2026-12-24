import { useAuth } from '@/hooks/useAuth';
import { useTracker } from '@/hooks/useTracker';

// Who else has had a hand in an entry. Empty for entries that are only the owner's.
export function useCredits() {
  const { user } = useAuth();
  const { isShared } = useTracker();
  const nameOf = (credit) => (credit.id === user?.id ? 'you' : credit.name);
  const isMine = ({ addedBy }) => Boolean(addedBy) && addedBy.id === user?.id;
  return {
    nameOf,
    // Helpers can only delete what they added. The server checks this too.
    canDelete: (entry) => !isShared || isMine(entry),
  };
}
