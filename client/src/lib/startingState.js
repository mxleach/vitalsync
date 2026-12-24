import { DEFAULT_SETTINGS } from './settings.js';

// What a new person starts with. They can rename, recolor or delete these labels.
export const emptyState = () => ({
  labels: [
    { id: 'back', name: 'Back pain', color: '#3f6fd8' },
    { id: 'headache', name: 'Headache', color: '#8a56c9' },
  ],
  medicines: [],
  doses: [],
  painEntries: [],
  periods: [],
  events: [],
  snoozed: {},
  checkInStatus: {},
  settings: DEFAULT_SETTINGS,
});
