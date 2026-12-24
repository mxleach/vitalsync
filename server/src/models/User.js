import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const HASH_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    name: { type: String, trim: true, maxlength: 80, default: '' },
    emailConfirmedAt: Date,
    passwordHash: { type: String, required: true },
    sessionVersion: { type: Number, default: 0 },
    widgetTokenHash: { type: String, index: true, sparse: true },
    // Settings, snoozed reminders and check-in status, stored as the client sends them.
    preferences: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
};

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
