import { useShade } from '@/hooks/useShade';
import { readableInk } from '@/lib/color';

export default function Swatch({ color, level, text = level }) {
  const background = useShade().shadeFor(color, level);
  return (
    <b className="swatch" style={{ background, color: readableInk(background) }}>
      {text}
    </b>
  );
}
