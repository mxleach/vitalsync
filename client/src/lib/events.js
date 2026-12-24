// Events cover whole days, from `start` to `end`, both 'YYYY-MM-DD'.
export const eventsCovering = (events, start, end = start) =>
  events.filter((e) => e.start <= start && end <= e.end);
