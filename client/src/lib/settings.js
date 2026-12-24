export const DEFAULT_SETTINGS = {
  theme: 'light',
  gauge: 'dial',
  colorBy: 'level', // or 'label', for shades of the label's own color
  dayLevel: 'overall', // or 'worst'. Sets a day's number and color on the calendar
  halfSteps: true,
  captionSet: 'function',
  levelCaptions: {}, // rewritten captions only: { function: { 6: '…' } }
  eventNames: [], // labels for special events, all made by the person
  snoozeMinutes: 10,
  checkInMinutes: 60,
  checkInLimit: 0, // how many times to ask after a dose, 0 for no limit
};
