import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// A browser or phone that said yes to notifications.
export const Device = mongoose.model(
  'Device',
  new mongoose.Schema({
    userId: { type: ObjectId, ref: 'User', required: true, index: true },
    endpoint: { type: String, required: true, unique: true, maxlength: 1000 },
    keys: {
      p256dh: { type: String, required: true, maxlength: 200 },
      auth: { type: String, required: true, maxlength: 100 },
    },
  }),
);

// Remembers what was sent, so nothing goes out twice. Cleans itself up after three days.
export const SentNotice = mongoose.model(
  'SentNotice',
  new mongoose.Schema({
    _id: String,
    sentAt: { type: Date, default: Date.now, expires: '3d' },
  }),
);

// The key pair that identifies this server to Apple, Google and Mozilla. Made on first use.
export const PushKeys = mongoose.model(
  'PushKeys',
  new mongoose.Schema({ _id: String, publicKey: String, privateKey: String }),
);
