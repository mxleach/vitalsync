const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const INK = '#16181d';

export const NO_LABEL_COLOR = '#7b8088';

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
const mix = (from, to, amount) => from.map((c, i) => c + (to[i] - c) * amount);

// A label's own color sits at 6/10. Lower levels fade toward white, higher ones darken.
export function severityShade(hex, level) {
  const color = toRgb(hex);
  if (level <= 6) return toHex(mix(WHITE, color, 0.16 + 0.84 * (level / 6)));
  return toHex(mix(color, BLACK, ((level - 6) / 4) * 0.5));
}

const LEVEL_COLORS = [
  [0, '#4fae6a'],
  [3, '#bdd35c'],
  [5, '#f5cf47'],
  [7, '#ee8b3a'],
  [10, '#b3261e'],
];

// Green at 0, yellow in the middle, red at 10.
export function levelShade(level) {
  const next = Math.max(
    1,
    LEVEL_COLORS.findIndex(([at]) => at >= level),
  );
  const [low, lowColor] = LEVEL_COLORS[next - 1];
  const [high, highColor] = LEVEL_COLORS[next];
  return toHex(mix(toRgb(lowColor), toRgb(highColor), (level - low) / (high - low)));
}

function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export function readableInk(background) {
  return contrast(background, INK) >= contrast(background, '#ffffff') ? INK : '#ffffff';
}

// Alternating light and dark bands read as polished metal once swept around a ring.
const CHROME_BANDS = [0.96, 0.5, 0.88, 0.22, 0.62, 1, 0.42, 0.9, 0.3, 0.74, 0.96];

export function chromeGradient(hex, angle = 0) {
  const tint = toRgb(hex);
  const stops = CHROME_BANDS.map((light) => {
    const gray = mix([24, 26, 32], WHITE, light);
    return toHex(mix(gray, mix(tint, WHITE, light * 0.75), 0.42));
  });
  return `conic-gradient(from ${angle}deg, ${stops.join(', ')})`;
}
