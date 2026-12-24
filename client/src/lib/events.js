// Things worth marking on a day that a pain level can't say. People can add their own.
export const EVENT_NAMES = ['Flare-up', 'ER trip', 'Hospital stay', 'Surgery'];

// Events cover whole days, from `start` to `end`, both 'YYYY-MM-DD'.
export const eventsCovering = (events, start, end = start) =>
  events.filter((e) => e.start <= start && end <= e.end);
