import { checkInTimes } from '../../../client/src/lib/checkIns.js';
import { Device } from '../models/notifications.js';
import { RECORDS } from '../models/records.js';
import { Share } from '../models/Share.js';
import { User } from '../models/User.js';
import { formatClock, localTime, toMinutes } from './localTime.js';
import { sendToUser } from './push.js';
import { claim, sendOnce } from './sendOnce.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// A sleeping server can wake up late. Up to this late, a reminder still goes out.
const GRACE = 30;
const isDue = (at, now) => at <= now && at > now - GRACE * MINUTE;

const list = new Intl.ListFormat('en', { type: 'conjunction' });

// Every scheduled dose that came due in the last few minutes and hasn't been logged.
async function dosesDue(userId, timeZone, now, snoozed = {}) {
  const { day, weekday, minutes } = localTime(now, timeZone);
  const midnight = Math.floor(now / MINUTE) * MINUTE - minutes * MINUTE;
  const medicines = await RECORDS.medicines
    .find({ userId, kind: 'scheduled', archived: { $ne: true }, days: weekday })
    .lean();
  const slots = medicines.flatMap((medicine) =>
    medicine.times.map((time) => {
      const slot = `${day}|${time}`;
      const key = `${medicine.id}|${slot}`;
      const dueAt = midnight + toMinutes(time) * MINUTE;
      return {
        medicine,
        time,
        slot,
        key,
        dueAt,
        remindAt: Math.max(dueAt, snoozed[key] ?? 0),
      };
    }),
  );
  const due = slots.filter(
    (s) => isDue(s.remindAt, now) && s.dueAt >= s.medicine.createdAt,
  );
  if (due.length === 0) return [];
  const logged = await RECORDS.doses
    .find({ userId, slot: { $in: due.map((s) => s.slot) } })
    .select('medicineId slot')
    .lean();
  const done = new Set(logged.map((d) => `${d.medicineId}|${d.slot}`));
  return due.filter((s) => !done.has(s.key));
}

async function claimed(items, keyOf) {
  const fresh = [];
  for (const item of items) if (await claim(keyOf(item))) fresh.push(item);
  return fresh;
}

async function remindAboutMedicines(user, now, config) {
  const due = await dosesDue(user._id, user.timeZone, now, user.preferences?.snoozed);
  const fresh = await claimed(due, (s) => `${user.id}:${s.key}:${s.remindAt}`);
  if (fresh.length === 0) return;
  const names = fresh.map(({ medicine }) => `${medicine.name} ${medicine.dosage}`.trim());
  await sendToUser(
    user,
    {
      title: 'Time for your medicine',
      body: list.format(names),
      url: '/?view=medicines',
    },
    config,
  );
}

async function remindAboutCheckIns(user, now, config) {
  const { weekday, minutes } = localTime(now, user.timeZone);
  const midnight = Math.floor(now / MINUTE) * MINUTE - minutes * MINUTE;
  const userId = user._id;
  const labels = await RECORDS.labels
    .find({ userId, archived: { $ne: true }, 'checkIn.enabled': true })
    .lean();
  const status = user.preferences?.checkInStatus ?? {};

  for (const label of labels) {
    if (!label.checkIn.days?.includes(weekday)) continue;
    const askedAt = checkInTimes(label.checkIn)
      .map((time) => midnight + toMinutes(time) * MINUTE)
      .filter((at) => at <= now && at >= (label.checkIn.since ?? 0))
      .at(-1);
    const { skipped = 0, snoozedUntil = 0 } = status[label.id] ?? {};
    const remindAt = Math.max(askedAt ?? 0, snoozedUntil);
    if (!askedAt || skipped >= askedAt || !isDue(remindAt, now)) continue;
    if (
      await RECORDS.painEntries.exists({
        userId,
        labelId: label.id,
        at: { $gte: askedAt },
      })
    )
      continue;
    await sendOnce(`${user.id}:check:${label.id}:${remindAt}`, () =>
      sendToUser(
        user,
        {
          title: 'Checking in',
          body: `How’s the ${label.name.toLowerCase()}?`,
          url: `/?label=${encodeURIComponent(label.id)}`,
        },
        config,
      ),
    );
  }

  const doses = await RECORDS.doses
    .find({ userId, nextCheckInAt: { $gt: now - GRACE * MINUTE, $lte: now } })
    .lean();
  for (const dose of doses) {
    await sendOnce(`${user.id}:after:${dose.id}:${dose.nextCheckInAt}`, () =>
      sendToUser(
        user,
        {
          title: 'Checking in',
          body: `Feeling better since the ${dose.name}?`,
          url: '/',
        },
        config,
      ),
    );
  }
}

const TIMED_KINDS = ['nothingLogged', 'medicineMissed'];

// Rules that go by the clock, always on the log owner's time.
async function checkTimedRules(share, now, config) {
  const { ownerId: owner, viewerId: viewer } = share;
  const send = (key, body) =>
    sendOnce(`${share.id}:${key}`, () =>
      sendToUser(
        viewer,
        { title: owner.name || 'VitalSync', body, url: `/?share=${share.id}` },
        config,
      ),
    );

  for (const rule of share.rules) {
    if (rule.kind === 'nothingLogged') {
      const { day, minutes } = localTime(now, owner.timeZone);
      const late = minutes - toMinutes(rule.time);
      if (late < 0 || late >= GRACE) continue;
      const midnight = now - minutes * MINUTE - (now % MINUTE);
      const [entry, period] = await Promise.all([
        RECORDS.painEntries.exists({
          userId: owner._id,
          at: { $gte: midnight, $lte: now },
        }),
        RECORDS.periods.exists({
          userId: owner._id,
          start: { $lte: day },
          end: { $gte: day },
        }),
      ]);
      if (!entry && !period)
        await send(`blank:${day}:${rule.time}`, 'Hasn’t logged a pain level today.');
    }
    if (rule.kind === 'medicineMissed' && share.medicines) {
      // Whatever was due that many hours ago and still isn't logged.
      for (const { medicine, time, key } of await dosesDue(
        owner._id,
        owner.timeZone,
        now - rule.hours * HOUR,
      ))
        await send(
          `late:${key}:${rule.hours}`,
          `${medicine.name} was due at ${formatClock(time)} and isn’t marked as taken.`,
        );
    }
  }
}

export async function sendReminders(config, now = Date.now()) {
  const withDevices = await Device.distinct('userId');
  if (withDevices.length === 0) return;

  const users = await User.find({ _id: { $in: withDevices } });
  for (const user of users) {
    if (user.notifications.medicines) await remindAboutMedicines(user, now, config);
    if (user.notifications.checkIns) await remindAboutCheckIns(user, now, config);
  }

  const shares = await Share.find({
    viewerId: { $in: withDevices },
    'rules.kind': { $in: TIMED_KINDS },
  }).populate(['ownerId', 'viewerId']);
  for (const share of shares) await checkTimedRules(share, now, config);
}

// Runs every minute for as long as the server is awake.
export function startReminders(config) {
  let isRunning = false;
  return setInterval(async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      await sendReminders(config);
    } catch (error) {
      console.error('Reminders failed:', error);
    } finally {
      isRunning = false;
    }
  }, MINUTE);
}
