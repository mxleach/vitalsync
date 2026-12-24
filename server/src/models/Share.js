import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const RULE_KINDS = [
  'painAtLeast',
  'painAtMost',
  'event',
  'medicineTaken',
  'medicineMissed',
  'nothingLogged',
];

// One thing the viewer asked to be told about. They start with none.
const ruleSchema = new mongoose.Schema(
  {
    kind: { type: String, required: true, enum: RULE_KINDS },
    level: { type: Number, default: 8, min: 0, max: 10 },
    labelId: { type: String, default: null, maxlength: 64 }, // null means any label
    hours: { type: Number, default: 2, min: 1, max: 12 },
    time: { type: String, default: '20:00', match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  },
  { _id: false },
);

// One person letting another see, and maybe help with, their log. It starts as an invite with no viewer.
const shareSchema = new mongoose.Schema(
  {
    ownerId: { type: ObjectId, ref: 'User', required: true, index: true },
    viewerId: { type: ObjectId, ref: 'User', index: true },
    // Only a hash is kept, and it's cleared once the invite is used.
    inviteHash: { type: String, index: true, sparse: true },
    inviteExpiresAt: Date,
    medicines: { type: Boolean, default: true },
    notes: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    // These two belong to the viewer, not the owner.
    rules: { type: [ruleSchema], default: [] },
    allowsMessages: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Share = mongoose.model('Share', shareSchema);
