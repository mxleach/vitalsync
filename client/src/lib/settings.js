export const DEFAULT_SETTINGS = {
  theme: 'light',
  gauge: 'dial',
  colorBy: 'level', // or 'label', for shades of the label's own color
  dayLevel: 'overall', // or 'worst'. Sets a day's number and color on the calendar
  halfSteps: true,
  captionSet: 'function',
  levelCaptions: {}, // rewritten captions only: { function: { 6: '…' } }
  snoozeMinutes: 10,
  checkInMinutes: 60,
  checkInLimit: 0, // how many times to ask after a dose, 0 for no limit
};
