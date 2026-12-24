import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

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
  },
  { timestamps: true },
);

export const Share = mongoose.model('Share', shareSchema);
