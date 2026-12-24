import { DEFAULT_SETTINGS } from './settings.js';
import { emptyState } from './startingState.js';

const GUEST_KEY = 'vitalsync-v2';
const V1_KEY = 'vitalsync-v1';

// v1 used short field names. Remove once nobody has v1 data left.
export function migrateV1(old) {
  return {
    labels: old.tags,
    medicines: old.meds.map(({ dose, every, gap, created, kind, ...rest }) => ({
      ...rest,
      dosage: dose,
      kind: kind === 'prn' ? 'asNeeded' : kind,
      checkInMinutes: every,
      minHoursBetween: gap,
      createdAt: created,
    })),
    doses: old.doses.map(({ medId, dose, at, every, checkAt, checks, ...rest }) => ({
      ...rest,
      medicineId: medId,
      dosage: dose,
      takenAt: at,
      checkInMinutes: every,
      nextCheckInAt: checkAt,
      checkIns: checks.map((c) => ({ at: c.at, feeling: c.feel })),
    })),
    painEntries: old.pains.map(({ tag, ...rest }) => ({ ...rest, labelId: tag })),
    snoozed: old.snooze,
    isSample: old.isSample,
  };
}

// Captions used to be one flat list, before there were two sets.
function upgradeSettings(settings = {}) {
  const captions = settings.levelCaptions ?? {};
  const isFlat = Object.keys(captions).some((key) => /^\d+$/.test(key));
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    // Used to be a plain average.
    dayLevel: settings.dayLevel === 'worst' ? 'worst' : DEFAULT_SETTINGS.dayLevel,
    levelCaptions: isFlat ? { function: captions } : captions,
  };
}

// Fills in anything added to the app since the entries were last saved.
export function withDefaults(state) {
  return { ...emptyState(), ...state, settings: upgradeSettings(state.settings) };
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    console.warn(`Could not read ${key}`, error);
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save ${key}`, error);
  }
}

function forget(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn(`Could not remove ${key}`, error);
  }
}

// Without an account, entries live here and nowhere else.
export function loadGuestState() {
  const v1 = read(V1_KEY);
  const saved = read(GUEST_KEY) ?? (v1 && migrateV1(v1));
  // Older versions started people off with made-up entries. Don't bring those back.
  return saved && !saved.isSample ? withDefaults(saved) : emptyState();
}

export const saveGuestState = (state) => write(GUEST_KEY, state);

export function clearGuestState() {
  forget(GUEST_KEY);
  forget(V1_KEY);
}

// With an account, this copy lets the app open offline and holds unsynced changes.
const cacheKey = (userId) => `vitalsync-user-${userId}`;
export const loadCache = (userId) => read(cacheKey(userId));
export const saveCache = (userId, cache) => write(cacheKey(userId), cache);
export const clearCache = (userId) => forget(cacheKey(userId));

const USER_KEY = 'vitalsync-last-user';
export const loadLastUser = () => read(USER_KEY);
export const saveLastUser = (user) => (user ? write(USER_KEY, user) : forget(USER_KEY));
