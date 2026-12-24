import * as webpush from 'web-push';
import { Device, PushKeys } from '../models/notifications.js';

const KEYS_ID = 'web-push';
const KEEP_TRYING_SECONDS = 60 * 60; // a reminder is no use hours later
const GONE = [404, 410]; // the person turned notifications off or removed the app

// The only services browsers use. Without this list, someone could register any address
// and have the server send requests to it.
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /\.push\.apple\.com$/,
  /\.push\.services\.mozilla\.com$/,
  /\.notify\.windows\.com$/,
];

export function isPushEndpoint(endpoint) {
  if (!URL.canParse(endpoint)) return false;
  const { protocol, hostname, port } = new URL(endpoint);
  return protocol === 'https:' && !port && PUSH_HOSTS.some((host) => host.test(hostname));
}

let keys;
export async function pushKeys() {
  keys ??= await PushKeys.findOneAndUpdate(
    { _id: KEYS_ID },
    { $setOnInsert: webpush.generateVAPIDKeys() },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  return keys;
}

async function sendWebPush(device, payload, { appUrl }) {
  const { publicKey, privateKey } = await pushKeys();
  // Apple turns away a localhost contact address.
  const subject = appUrl.startsWith('https:') ? appUrl : 'mailto:dev@example.com';
  await webpush.sendNotification(device, payload, {
    TTL: KEEP_TRYING_SECONDS,
    urgency: 'high',
    vapidDetails: { subject, publicKey, privateKey },
  });
}

// Sends to every device the person turned on. Resolves to how many took it.
export async function sendToUser(user, { title, body, url }, config) {
  const send = config.sendPush ?? sendWebPush;
  const isPrivate = user.notifications?.hideDetails;
  const payload = JSON.stringify({
    title: isPrivate ? 'VitalSync' : title,
    body: isPrivate ? 'Something new. Open the app to see it.' : body,
    url,
  });
  const devices = await Device.find({ userId: user._id }).select('endpoint keys').lean();
  const results = await Promise.all(
    devices.map(async (device) => {
      try {
        await send({ endpoint: device.endpoint, keys: device.keys }, payload, config);
        return true;
      } catch (error) {
        if (GONE.includes(error.statusCode)) await Device.deleteOne({ _id: device._id });
        else console.error('Notification failed:', error.statusCode ?? error.message);
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
}
