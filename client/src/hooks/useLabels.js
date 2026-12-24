import { useTracker } from '@/hooks/useTracker';
import { NO_LABEL_COLOR } from '@/lib/color';

const NO_LABEL = { id: null, name: 'No label', color: NO_LABEL_COLOR };

export function useLabels() {
  const { labels } = useTracker().state;
  return {
    activeLabels: labels.filter((l) => !l.archived),
    labelFor: (id) => labels.find((l) => l.id === id) ?? NO_LABEL,
  };
}
