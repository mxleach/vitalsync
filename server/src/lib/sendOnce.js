import { SentNotice } from '../models/notifications.js';

const DUPLICATE = 11000;

// Marks a notice as sent. False means it already went out.
export async function claim(key) {
  try {
    await SentNotice.create({ _id: key });
    return true;
  } catch (error) {
    if (error.code === DUPLICATE) return false;
    throw error;
  }
}

export async function sendOnce(key, send) {
  if (await claim(key)) await send();
}
