import { api } from './api.js';

const isSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isApplePhone = () =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration();
  return registration?.pushManager.getSubscription() ?? null;
}

// 'on', 'off', 'blocked', 'needsHomeScreen' or 'unsupported'
export async function pushStatus() {
  if (!isSupported()) return isApplePhone() ? 'needsHomeScreen' : 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const isOn = Notification.permission === 'granted' && (await currentSubscription());
  return isOn ? 'on' : 'off';
}

// Call this straight from a tap. Browsers ignore permission requests from anywhere else.
export async function turnOnPush(publicKey) {
  if ((await Notification.requestPermission()) !== 'granted') return;
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  await api.saveDevice(subscription.toJSON());
}

export async function turnOffPush() {
  const subscription = isSupported() && (await currentSubscription());
  if (!subscription) return;
  await api.removeDevice(subscription.endpoint);
  await subscription.unsubscribe();
}

// Run when the app opens, so the server knows whose device this is and their time zone.
export async function refreshDevice() {
  const { timeZone } = await api.getNotifications();
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (here && here !== timeZone) await api.saveNotifications({ timeZone: here });
  if ((await pushStatus()) === 'on')
    await api.saveDevice((await currentSubscription()).toJSON());
}
