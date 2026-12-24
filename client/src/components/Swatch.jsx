import { readableInk, severityShade } from '@/lib/color';

export default function Swatch({ color, level, text = level }) {
  const background = severityShade(color, level);
  return (
    <b className="swatch" style={{ background, color: readableInk(background) }}>
      {text}
    </b>
  );
}
