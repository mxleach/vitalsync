import { RECORDS } from '../models/records.js';
import { Share } from '../models/Share.js';
import { User } from '../models/User.js';
import { sendOnce } from './sendOnce.js';
import { localTime } from './localTime.js';
import { sendToUser } from './push.js';

const DAY = 24 * 60 * 60_000;

// Filling in last week shouldn't set off anyone's phone.
const isCurrent = (at, now) => at > now - DAY && at <= now + 60_000;

const matchesPain =
  ({ level, labelId }) =>
  (rule) =>
    (!rule.labelId || rule.labelId === labelId) &&
    ((rule.kind === 'painAtLeast' && level >= rule.level) ||
      (rule.kind === 'painAtMost' && level <= rule.level));

function describePain({ level, labelId }, labels) {
  const name = labels.get(labelId) ?? 'Pain';
  return level === 0 && !labelId
    ? 'No pain right now.'
    : `${name} at ${level} out of 10.`;
}

// Works out what one person asked to hear about from what was just saved. `share` also
// says what they're allowed to see, which can change after they picked their rules.
function alertsFor(share, changes, { labels, now, today }) {
  const has = (kind) => share.rules.some((rule) => rule.kind === kind);
  const alerts = [];
  for (const { collection, before, after } of changes) {
    if (collection === 'painEntries') {
      const isNews = !after.fromMemory && isCurrent(after.at, now);
      if (isNews && before?.level !== after.level && share.rules.some(matchesPain(after)))
        alerts.push({
          key: `pain:${after.id}:${after.level}`,
          body: describePain(after, labels),
        });
    }
    if (collection === 'events' && share.notes && has('event')) {
      if (!before && after.end >= today)
        alerts.push({ key: `event:${after.id}`, body: `Special event: ${after.name}.` });
    }
    if (collection === 'doses' && share.medicines && has('medicineTaken')) {
      const isNews = before?.status !== 'taken' && isCurrent(after.takenAt, now);
      if (after.status === 'taken' && isNews)
        alerts.push({
          key: `dose:${after.id}`,
          body: `Took ${after.name} ${after.dosage}`.trim(),
        });
    }
  }
  return alerts;
}

// Called after entries are saved, by the owner or by someone helping.
export async function alertAboutChanges({ ownerId, editor, changes }, config) {
  if (changes.length === 0) return;
  const owner = await User.findById(ownerId);
  const isHelper = !editor._id.equals(ownerId);
  const now = Date.now();

  if (isHelper && owner.notifications.helpers) {
    const verb = changes.every((c) => !c.before) ? 'added to' : 'changed';
    await sendToUser(
      owner,
      {
        title: editor.name || 'Someone',
        body: `${editor.name || 'Someone'} ${verb} your log.`,
        url: '/?view=calendar',
      },
      config,
    );
  }

  const shares = await Share.find({
    ownerId,
    viewerId: { $exists: true, $ne: editor._id },
    'rules.0': { $exists: true },
  }).populate('viewerId');
  if (shares.length === 0) return;

  const labels = new Map(
    (await RECORDS.labels.find({ userId: ownerId }).lean()).map((l) => [l.id, l.name]),
  );
  const today = localTime(now, owner.timeZone).day;
  for (const share of shares) {
    for (const { key, body } of alertsFor(share, changes, { labels, now, today })) {
      await sendOnce(`${share.id}:${key}`, () =>
        sendToUser(
          share.viewerId,
          { title: owner.name || 'VitalSync', body, url: `/?share=${share.id}` },
          config,
        ),
      );
    }
  }
}
