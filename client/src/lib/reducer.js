import { isLastCheckIn } from './schedule.js';
import { MINUTE } from './time.js';

const update = (list, id, changes) =>
  list.map((item) => (item.id === id ? { ...item, ...changes } : item));
const remove = (list, id) => list.filter((item) => item.id !== id);

export const isLabelUsed = ({ painEntries, periods }, labelId) =>
  [...painEntries, ...periods].some((entry) => entry.labelId === labelId);

export function reducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return action.state;

    case 'settingsChanged':
      return { ...state, settings: { ...state.settings, ...action.changes } };

    case 'painAdded':
      return { ...state, painEntries: [...state.painEntries, action.entry] };
    case 'painChanged':
      return {
        ...state,
        painEntries: update(state.painEntries, action.id, action.changes),
      };
    case 'painDeleted':
      return { ...state, painEntries: remove(state.painEntries, action.id) };

    case 'periodAdded':
      return { ...state, periods: [...state.periods, action.period] };
    case 'periodChanged':
      return { ...state, periods: update(state.periods, action.id, action.changes) };
    case 'periodDeleted':
      return { ...state, periods: remove(state.periods, action.id) };

    case 'eventAdded':
      return { ...state, events: [...state.events, action.event] };
    case 'eventChanged':
      return { ...state, events: update(state.events, action.id, action.changes) };
    case 'eventDeleted':
      return { ...state, events: remove(state.events, action.id) };

    case 'labelAdded':
      return { ...state, labels: [...state.labels, action.label] };
    case 'labelChanged':
      return { ...state, labels: update(state.labels, action.id, action.changes) };
    case 'labelDeleted': {
      // Labels in use are archived so past entries keep their name and color.
      const inUse = isLabelUsed(state, action.id);
      return {
        ...state,
        labels: inUse
          ? update(state.labels, action.id, { archived: true })
          : remove(state.labels, action.id),
      };
    }

    case 'medicineSaved': {
      const exists = state.medicines.some((m) => m.id === action.medicine.id);
      return {
        ...state,
        medicines: exists
          ? update(state.medicines, action.medicine.id, action.medicine)
          : [...state.medicines, action.medicine],
      };
    }
    case 'medicineArchived':
      return {
        ...state,
        medicines: update(state.medicines, action.id, { archived: true }),
      };

    case 'doseAdded':
      return { ...state, doses: [...state.doses, action.dose] };
    case 'doseChanged':
      return { ...state, doses: update(state.doses, action.id, action.changes) };
    case 'doseDeleted':
      return { ...state, doses: remove(state.doses, action.id) };
    case 'reminderSnoozed':
      return { ...state, snoozed: { ...state.snoozed, [action.key]: action.until } };

    case 'checkInAnswered': {
      const dose = state.doses.find((d) => d.id === action.id);
      return {
        ...state,
        doses: update(state.doses, action.id, {
          checkIns: [...dose.checkIns, { at: action.at, feeling: action.feeling }],
          nextCheckInAt: isLastCheckIn(dose, state.settings)
            ? null
            : action.at + dose.checkInMinutes * MINUTE,
        }),
      };
    }
    case 'checkInStatusChanged':
      return {
        ...state,
        checkInStatus: {
          ...state.checkInStatus,
          [action.labelId]: { ...state.checkInStatus[action.labelId], ...action.status },
        },
      };
    case 'checkInsStopped':
      return { ...state, doses: update(state.doses, action.id, { nextCheckInAt: null }) };

    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
