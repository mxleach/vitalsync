import { useTracker } from '@/hooks/useTracker';
import { levelShade, NO_LABEL_COLOR, severityShade } from '@/lib/color';

// Green to red by default. In Settings it can be shades of the label's own color instead.
export function useShade() {
  const byLabel = useTracker().state.settings.colorBy === 'label';
  return {
    shadeFor: (color, level) =>
      byLabel ? severityShade(color, level) : levelShade(level),
    chromeTint: (color) => (byLabel ? color : NO_LABEL_COLOR),
  };
}
