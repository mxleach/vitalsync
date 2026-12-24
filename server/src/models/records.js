import mongoose from 'mongoose';

const { ObjectId, Mixed } = mongoose.Schema.Types;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

const level = { type: Number, required: true, min: 0, max: 10 };
const text = (maxlength) => ({ type: String, default: '', maxlength });
const timestamp = { type: Number, required: true };

// Set by the server when someone the log is shared with adds or changes an entry.
const credit = new mongoose.Schema(
  { id: String, name: String, at: Number },
  { _id: false, id: false },
);
const credits = { addedBy: credit, editedBy: credit };

// The client makes the ids, so entries logged offline keep theirs once they sync.
function recordModel(name, fields) {
  const schema = new mongoose.Schema(
    {
      userId: { type: ObjectId, ref: 'User', required: true },
      id: { type: String, required: true, maxlength: 64 },
      ...fields,
    },
    { id: false, versionKey: false },
  );
  schema.index({ userId: 1, id: 1 }, { unique: true });
  return mongoose.model(name, schema);
}

export const RECORDS = {
  labels: recordModel('Label', {
    name: { type: String, required: true, maxlength: 80 },
    color: { type: String, required: true, match: /^#[0-9a-f]{6}$/i },
    archived: Boolean,
    checkIn: Mixed,
  }),
  medicines: recordModel('Medicine', {
    name: { type: String, required: true, maxlength: 120 },
    dosage: text(120),
    reason: text(300),
    kind: { type: String, required: true, enum: ['scheduled', 'asNeeded'] },
    times: [{ type: String, match: TIME }],
    days: [{ type: Number, min: 0, max: 6 }],
    checkInMinutes: { type: Number, default: 0, min: 0 },
    checkInLimit: { type: Number, min: 0 },
    minHoursBetween: { type: Number, default: 0, min: 0 },
    createdAt: timestamp,
    archived: Boolean,
  }),
  doses: recordModel('Dose', {
    ...credits,
    medicineId: { type: String, required: true },
    name: { type: String, required: true, maxlength: 120 },
    dosage: text(120),
    reason: text(300),
    note: text(2000),
    takenAt: timestamp,
    slot: { type: String, default: null },
    status: { type: String, required: true, enum: ['taken', 'skipped'] },
    checkInMinutes: { type: Number, default: 0, min: 0 },
    checkInLimit: { type: Number, min: 0 },
    checkIns: [
      {
        _id: false,
        at: timestamp,
        feeling: { type: String, enum: ['Better', 'Same', 'Worse'] },
      },
    ],
    nextCheckInAt: { type: Number, default: null },
  }),
  events: recordModel('Event', {
    ...credits,
    name: { type: String, required: true, maxlength: 80 },
    start: { type: String, required: true, match: DAY },
    end: { type: String, required: true, match: DAY },
    note: text(2000),
  }),
  painEntries: recordModel('PainEntry', {
    ...credits,
    at: timestamp,
    level,
    labelId: { type: String, default: null },
    note: text(2000),
    // Only for entries added after the day was over.
    fromMemory: Boolean,
    helped: { type: String, maxlength: 2000 },
    worsened: { type: String, maxlength: 2000 },
  }),
  periods: recordModel('Period', {
    ...credits,
    start: { type: String, required: true, match: DAY },
    end: { type: String, required: true, match: DAY },
    low: level,
    high: level,
    labelId: { type: String, default: null },
    note: text(2000),
    helped: text(2000),
    worsened: text(2000),
  }),
};
