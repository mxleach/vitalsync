import { useShares } from '@/hooks/useShares';
import { useTracker } from '@/hooks/useTracker';
import { api } from '@/lib/api';

export default function ShareBack({ share }) {
  const { sharedByMe, refresh } = useShares();
  const { notify } = useTracker();
  if (sharedByMe.some((s) => s.personId === share.personId)) return null;

  async function shareBack() {
    try {
      await api.shareBack(share.id);
      await refresh();
      notify(`${share.name} can see your log now. Change what they see in Settings.`);
    } catch (problem) {
      notify(problem.message);
    }
  }

  return (
    <button type="button" className="text-button" onClick={shareBack}>
      Share mine back
    </button>
  );
}
