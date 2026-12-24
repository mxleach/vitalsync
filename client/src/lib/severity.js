export const MAX_LEVEL = 10;

export const roundLevel = (level, step) => Math.round(level / step) * step;

// Both sets are our own wording. The first borrows its approach from the DVPRS, whose text
// may only be used unaltered. The second borrows from the Mankoski Pain Scale.
export const CAPTION_SETS = {
  function: {
    name: 'What I can do',
    captions: [
      'No pain.',
      'Barely there. I forget about it.',
      'I notice it, but it changes nothing.',
      'It pulls my attention now and then.',
      'Distracting, but I still get everything done.',
      'I cut some things short or skip them.',
      'I can’t tune it out. I avoid my usual routine.',
      'It’s most of what I think about. Daily tasks don’t get done.',
      'Even small things are hard to do.',
      'I can’t do anything except get through it.',
      'The worst pain I can imagine.',
    ],
  },
  medicine: {
    name: 'What medicine does',
    captions: [
      'No pain.',
      'A small ache. I wouldn’t take anything for it.',
      'It nags a little. Still nothing I’d take medicine for.',
      'It distracts me. Something mild clears it up.',
      'I forget it when I’m busy. Something mild holds it for a while.',
      'I can’t ignore it for long. Something mild only takes the edge off.',
      'It’s always there, but I still show up. Mild medicine isn’t enough.',
      'It’s hard to focus or sleep. Stronger medicine only partly helps.',
      'I can barely move around. Even reading or talking takes effort.',
      'I can’t hold a conversation. Medicine hardly touches it.',
      'Beyond anything I can cope with.',
    ],
  },
};

export const originalCaptions = ({ captionSet }) => CAPTION_SETS[captionSet].captions;

export const captionsFor = (settings) =>
  originalCaptions(settings).map(
    (text, level) => settings.levelCaptions[settings.captionSet]?.[level] ?? text,
  );

// "No pain today" isn't about any one label.
export const isPainFree = ({ level, labelId }) => level === 0 && labelId === null;

export function describeLevel(level) {
  if (level === 0) return 'No pain';
  if (level < 5) return 'Mild';
  if (level < 7) return 'Moderate';
  return 'Severe';
}
