import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { sendReminders } from '../src/lib/reminders.js';
import { createApp } from '../src/app.js';

const MONGODB_URI =
  process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/vitalsync-test';
const sentEmails = [];
const pushes = [];
const config = {
  sendPush: async (device, payload) =>
    pushes.push({ device: device.endpoint.split('/').pop(), ...JSON.parse(payload) }),
  appUrl: 'https://vitalsync.test',
  emailsPerHour: 1000,
  sendEmail: async (email) => sentEmails.push(email),
  jwtSecret: 'test-secret-that-is-long-enough-to-pass',
  isProduction: false,
  authAttempts: 1000,
};
const entry = {
  id: 'e1',
  at: 1_700_000_000_000,
  level: 6.5,
  labelId: 'kidney',
  note: 'Left side',
};

let server;
let baseUrl;

before(async () => {
  await mongoose.connect(MONGODB_URI);
  await new Promise((resolve) => {
    server = createApp(config).listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

beforeEach(async () => {
  sentEmails.length = 0;
  pushes.length = 0;
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((Model) => Model.syncIndexes()));
});

after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

// A tiny browser stand-in that remembers its session cookie.
function createClient() {
  let cookie = '';
  return async function request(method, path, body, headers = {}) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie, ...headers },
      body: body && JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, setCookie, body: await res.json().catch(() => null) };
  };
}

async function signUp(email = 'max@example.com', name = 'Max') {
  const request = createClient();
  const res = await request('POST', '/auth/signup', {
    name,
    email,
    password: 'correct horse',
  });
  assert.equal(res.status, 201);
  return request;
}

test('signing up starts a session the page script can’t read', async () => {
  const request = createClient();
  const res = await request('POST', '/auth/signup', {
    name: 'Max',
    email: ' Max@Example.com ',
    password: 'correct horse',
  });
  assert.match(res.setCookie, /HttpOnly/);
  assert.equal((await request('GET', '/auth/me')).body.user.email, 'max@example.com');
  assert.equal(res.body.user.passwordHash, undefined);
});

test('duplicate emails, short passwords and wrong passwords are refused', async () => {
  await signUp();
  const request = createClient();
  assert.equal(
    (
      await request('POST', '/auth/signup', {
        name: 'Max',
        email: 'max@example.com',
        password: 'another one',
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await request('POST', '/auth/signup', {
        name: 'Max',
        email: 'new@example.com',
        password: 'short',
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request('POST', '/auth/login', {
        email: 'max@example.com',
        password: 'wrong password',
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await request('POST', '/auth/login', {
        email: { $ne: null },
        password: 'correct horse',
      })
    ).status,
    400,
  );
});

test('entries save, update and delete', async () => {
  const request = await signUp();
  await request('PATCH', '/tracker', {
    upserts: { painEntries: [entry] },
    preferences: { settings: { gauge: 'bar' } },
  });
  await request('PATCH', '/tracker', {
    upserts: { painEntries: [{ ...entry, level: 8 }] },
  });

  const saved = (await request('GET', '/tracker')).body;
  assert.deepEqual(saved.painEntries, [{ ...entry, level: 8 }]);
  assert.equal(saved.preferences.settings.gauge, 'bar');

  await request('PATCH', '/tracker', { deletes: { painEntries: ['e1'] } });
  assert.deepEqual((await request('GET', '/tracker')).body.painEntries, []);
});

test('people can’t see or change each other’s entries', async () => {
  const max = await signUp();
  const other = await signUp('other@example.com');
  await max('PATCH', '/tracker', { upserts: { painEntries: [entry] } });
  const maxId = (await max('GET', '/auth/me')).body.user.id;

  await other('PATCH', '/tracker', {
    upserts: { painEntries: [{ ...entry, userId: maxId, level: 1 }] },
  });
  await other('PATCH', '/tracker', { deletes: { painEntries: ['e1'] } });

  assert.equal((await max('GET', '/tracker')).body.painEntries[0].level, 6.5);
  assert.equal((await createClient()('GET', '/tracker')).status, 401);
});

test('one bad item stops the whole save', async () => {
  const request = await signUp();
  const res = await request('PATCH', '/tracker', {
    upserts: { painEntries: [entry, { ...entry, id: 'e2', level: 99 }] },
  });
  assert.equal(res.status, 400);
  assert.deepEqual((await request('GET', '/tracker')).body.painEntries, []);
});

test('the widget key reads the summary and nothing else, until it’s revoked', async () => {
  const request = await signUp();
  await request('PATCH', '/tracker', {
    upserts: {
      painEntries: [entry],
      labels: [{ id: 'kidney', name: 'Kidney', color: '#e0457b' }],
    },
  });
  const { token } = (await request('POST', '/widget/token')).body;
  const widget = createClient();
  const headers = { authorization: `Bearer ${token}` };

  assert.equal(
    (await widget('GET', '/widget/summary', undefined, headers)).body.lastEntry.level,
    6.5,
  );
  assert.equal((await widget('GET', '/tracker', undefined, headers)).status, 401);
  await request('DELETE', '/widget/token');
  assert.equal((await widget('GET', '/widget/summary', undefined, headers)).status, 401);
});

test('a new password ends other sessions', async () => {
  const phone = await signUp();
  const laptop = createClient();
  await laptop('POST', '/auth/login', {
    email: 'max@example.com',
    password: 'correct horse',
  });
  await laptop('POST', '/auth/password', {
    currentPassword: 'correct horse',
    newPassword: 'battery staple',
  });
  assert.equal((await laptop('GET', '/auth/me')).status, 200);
  assert.equal((await phone('GET', '/auth/me')).status, 401);
});

test('deleting an account needs the password and removes everything', async () => {
  const request = await signUp();
  await request('PATCH', '/tracker', { upserts: { painEntries: [entry] } });
  assert.equal(
    (await request('DELETE', '/auth/me', { password: 'nope nope' })).status,
    403,
  );
  assert.equal(
    (await request('DELETE', '/auth/me', { password: 'correct horse' })).status,
    204,
  );
  assert.equal(await mongoose.models.PainEntry.countDocuments(), 0);
  assert.equal(await mongoose.models.User.countDocuments(), 0);
});

const linkToken = () =>
  new URL(sentEmails.at(-1).text.match(/https:\S+/)[0]).searchParams.get('confirm');

test('signing up needs a name, which can be changed later', async () => {
  const request = createClient();
  const signup = { email: 'max@example.com', password: 'correct horse' };
  assert.equal((await request('POST', '/auth/signup', signup)).status, 400);
  assert.equal(
    (await request('POST', '/auth/signup', { ...signup, name: '  ' })).status,
    400,
  );
  assert.equal(
    (await request('POST', '/auth/signup', { ...signup, name: ' Max ' })).body.user.name,
    'Max',
  );
  assert.equal(
    (await request('PATCH', '/auth/me', { name: 'Maxwell' })).body.user.name,
    'Maxwell',
  );
});

test('the emailed link confirms the address', async () => {
  const request = await signUp();
  assert.equal(sentEmails[0].to, 'max@example.com');
  assert.equal((await request('GET', '/auth/me')).body.user.needsConfirmation, true);

  // Opened on another device, with no session.
  assert.equal(
    (await createClient()('POST', '/auth/confirm', { token: linkToken() })).status,
    204,
  );
  assert.equal((await request('GET', '/auth/me')).body.user.needsConfirmation, false);
});

test('session tokens and confirmation links can’t stand in for each other', async () => {
  const request = createClient();
  const { setCookie } = await request('POST', '/auth/signup', {
    name: 'Max',
    email: 'max@example.com',
    password: 'correct horse',
  });
  const session = setCookie.split(';')[0].split('=')[1];
  assert.equal((await request('POST', '/auth/confirm', { token: session })).status, 400);
  assert.equal((await request('POST', '/auth/confirm', { token: 'junk' })).status, 400);
  assert.equal((await request('POST', '/auth/confirm')).status, 400);
  const asSession = { cookie: `vitalsync_session=${linkToken()}` };
  assert.equal(
    (await createClient()('GET', '/auth/me', undefined, asSession)).status,
    401,
  );
});

async function shareLog(owner, viewer, permissions) {
  const { token } = (await owner('POST', '/shares', permissions)).body;
  const { id } = (await viewer('POST', '/shares/accept', { token })).body;
  return { token, id };
}

const dose = {
  id: 'd1',
  medicineId: 'm1',
  name: 'Magnesium',
  takenAt: 1_700_000_000_000,
  status: 'taken',
};

test('someone invited can read the log but never change it', async () => {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  await max('PATCH', '/tracker', { upserts: { painEntries: [entry], doses: [dose] } });
  const { token } = (await max('POST', '/shares', {})).body;

  assert.equal(
    (await createClient()('POST', '/shares/invite', { token })).body.name,
    'Max',
  );
  const { id } = (await landy('POST', '/shares/accept', { token })).body;

  const log = (await landy('GET', `/shares/${id}/log`)).body;
  assert.equal(log.name, 'Max');
  assert.equal(log.painEntries[0].level, 6.5);
  assert.equal(log.painEntries[0].note, undefined, 'notes are private unless shared');
  assert.equal(log.doses.length, 1);
  assert.equal((await landy('GET', '/shares')).body.sharedWithMe[0].name, 'Max');
  assert.equal((await max('GET', '/shares')).body.sharedByMe[0].name, 'Landy');
  assert.equal((await landy('PATCH', `/shares/${id}`, { notes: true })).status, 404);
  assert.deepEqual((await landy('GET', '/tracker')).body.painEntries, []);
});

test('the owner decides what is shown, and can stop sharing', async () => {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  await max('PATCH', '/tracker', { upserts: { painEntries: [entry], doses: [dose] } });
  const { id } = await shareLog(max, landy, { medicines: false });
  assert.deepEqual((await landy('GET', `/shares/${id}/log`)).body.doses, []);

  await max('PATCH', `/shares/${id}`, { notes: true });
  assert.equal(
    (await landy('GET', `/shares/${id}/log`)).body.painEntries[0].note,
    'Left side',
  );

  await max('DELETE', `/shares/${id}`);
  assert.equal((await landy('GET', `/shares/${id}/log`)).status, 404);
});

test('an invite works once, not for its owner, and not for strangers', async () => {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  const other = await signUp('other@example.com', 'Other');
  const { token } = (await max('POST', '/shares')).body;
  assert.equal((await max('POST', '/shares/accept', { token })).status, 400);
  const { id } = (await landy('POST', '/shares/accept', { token })).body;
  assert.equal((await other('POST', '/shares/accept', { token })).status, 404);
  assert.equal(
    (await other('POST', '/shares/accept', { token: { $ne: null } })).status,
    404,
  );
  assert.equal((await other('GET', `/shares/${id}/log`)).status, 404);
  await other('DELETE', `/shares/${id}`);
  assert.equal((await landy('GET', `/shares/${id}/log`)).status, 200);
  assert.equal((await other('GET', '/shares/junk/log')).status, 404);

  await max('DELETE', '/auth/me', { password: 'correct horse' });
  assert.deepEqual((await landy('GET', '/shares')).body.sharedWithMe, []);
});

test('opening the app renews the session', async () => {
  const request = await signUp();
  assert.match((await request('GET', '/auth/me')).setCookie, /Max-Age=7776000/);
});

test('a helper can add and edit, and every change carries their name', async () => {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  const read = async () => (await max('GET', '/tracker')).body;
  await max('PATCH', '/tracker', { upserts: { painEntries: [entry] } });
  const { id } = await shareLog(max, landy, { edit: true });
  const save = (changes) => landy('PATCH', `/shares/${id}/log`, changes);
  const log = (await landy('GET', `/shares/${id}/log`)).body;
  assert.equal(log.canEdit, true);
  assert.equal(log.painEntries[0].note, 'Left side');

  const forged = { id: 'x', name: 'Max' };
  await save({
    upserts: {
      painEntries: [
        { ...entry, level: 8 },
        { ...entry, id: 'e2', addedBy: forged },
      ],
      labels: [{ id: 'l', name: 'Nope', color: '#000000' }],
    },
  });
  let { painEntries, labels } = await read();
  assert.deepEqual(
    painEntries.map((e) => [e.level, e.addedBy?.name, e.editedBy?.name]),
    [
      [8, undefined, 'Landy'],
      [6.5, 'Landy', undefined],
    ],
  );
  assert.deepEqual(labels, [], 'helpers can’t change labels');

  // The owner's own save can't wipe the credit.
  await max('PATCH', '/tracker', {
    upserts: { painEntries: [{ ...entry, id: 'e2', level: 2 }] },
  });
  assert.equal((await read()).painEntries[1].addedBy.name, 'Landy');
  assert.equal((await read()).painEntries[1].editedBy.name, 'Max');

  await save({ deletes: { painEntries: ['e1', 'e2'] } });
  assert.deepEqual(
    (await read()).painEntries.map((e) => e.id),
    ['e1'],
    'only their own can be deleted',
  );
});

test('edit access is off by default, and hiding something turns it off', async () => {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  const { id } = await shareLog(max, landy, {});
  const add = () =>
    landy('PATCH', `/shares/${id}/log`, { upserts: { painEntries: [entry] } });
  assert.equal((await add()).status, 403);
  await max('PATCH', `/shares/${id}`, { edit: true });
  assert.equal((await add()).status, 204);
  await max('PATCH', `/shares/${id}`, { notes: false });
  assert.equal((await add()).status, 403);
  await max('PATCH', '/tracker', {
    upserts: { painEntries: [{ ...entry, id: 'mine' }] },
  });
  const mine = (await max('GET', '/tracker')).body.painEntries.find(
    (e) => e.id === 'mine',
  );
  assert.equal(mine.addedBy, undefined);
});

test('special events save, and are shared only along with notes', async () => {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  const event = { id: 'v1', name: 'ER trip', start: '2026-03-01', end: '2026-03-02' };
  await max('PATCH', '/tracker', { upserts: { events: [event] } });
  assert.equal((await max('GET', '/tracker')).body.events[0].name, 'ER trip');
  const { id } = await shareLog(max, landy, {});
  const read = async () => (await landy('GET', `/shares/${id}/log`)).body.events;
  assert.deepEqual(await read(), []);
  await max('PATCH', `/shares/${id}`, { edit: true });
  assert.equal((await read()).length, 1);
  await landy('PATCH', `/shares/${id}/log`, {
    upserts: { events: [{ ...event, id: 'v2', name: 'Surgery' }] },
  });
  assert.equal((await read())[1].addedBy.name, 'Landy');
});

const turnOn = (request, name) =>
  request('PUT', '/notifications/device', {
    endpoint: `https://web.push.apple.com/${name}`,
    keys: { p256dh: 'key', auth: 'secret' },
  });
const bodies = () => pushes.map((p) => `${p.device}: ${p.body}`);
// Alerts go out after the response, so give them a moment.
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
const logPain = async (request, id, level, extra) => {
  await request('PATCH', '/tracker', {
    upserts: { painEntries: [{ id, at: Date.now(), level, labelId: 'back', ...extra }] },
  });
  await settle();
};

async function sharedPair(permissions) {
  const max = await signUp();
  const landy = await signUp('landy@example.com', 'Landy');
  await max('PATCH', '/tracker', {
    upserts: { labels: [{ id: 'back', name: 'Back pain', color: '#3f6fd8' }] },
  });
  const { id } = await shareLog(max, landy, permissions);
  await turnOn(max, 'max');
  await turnOn(landy, 'landy');
  const setRules = (rules, more) =>
    landy('PUT', `/shares/${id}/rules`, { rules, ...more });
  return { max, landy, id, setRules };
}

test('a viewer hears nothing until they choose, then only what they chose', async () => {
  const { max, landy, setRules } = await sharedPair({});
  await logPain(max, 'a', 10);
  assert.deepEqual(bodies(), []);

  assert.equal((await setRules([{ kind: 'painAtLeast', level: 8 }])).status, 204);
  await logPain(max, 'b', 7.5);
  await logPain(max, 'c', 8);
  await logPain(max, 'c', 8, { note: 'edited' });
  await logPain(max, 'd', 9, { fromMemory: true });
  await logPain(max, 'e', 9, { at: Date.now() - 3 * 86_400_000 });
  assert.deepEqual(bodies(), ['landy: Back pain at 8 out of 10.']);

  await setRules([{ kind: 'painAtLeast', level: 5, labelId: 'headache' }]);
  await logPain(max, 'f', 10);
  assert.equal(pushes.length, 1, 'other labels stay quiet');

  await landy('PATCH', '/notifications', { hideDetails: true });
  await setRules([{ kind: 'painAtMost', level: 2 }]);
  await logPain(max, 'g', 1);
  assert.equal(pushes[1].body, 'Something new. Open the app to see it.');
  assert.equal(pushes[1].title, 'VitalSync');
});

test('notifications never reveal what isn’t shared', async () => {
  const { max, setRules, id } = await sharedPair({ medicines: false, notes: false });
  await setRules([{ kind: 'event' }, { kind: 'medicineTaken' }]);
  const save = async (n) => {
    const day = new Date().toISOString().slice(0, 10);
    await max('PATCH', '/tracker', {
      upserts: {
        events: [{ id: `v${n}`, name: 'ER trip', start: day, end: '2099-01-01' }],
        doses: [{ ...dose, id: `d${n}`, dosage: '200 mg', takenAt: Date.now() }],
      },
    });
    await settle();
  };
  await save(1);
  assert.deepEqual(bodies(), []);
  await max('PATCH', `/shares/${id}`, { medicines: true, notes: true });
  await save(2);
  assert.deepEqual(bodies().sort(), [
    'landy: Special event: ER trip.',
    'landy: Took Magnesium 200 mg',
  ]);
});

test('medicine reminders go only to the owner, once, on their own clock', async () => {
  const { max, setRules } = await sharedPair({});
  await max('PATCH', '/notifications', { timeZone: 'America/Los_Angeles' });
  const medicine = {
    id: 'm1',
    name: 'Vitamin D',
    dosage: '1000 IU',
    kind: 'scheduled',
    times: ['08:00'],
    days: [0, 1, 2, 3, 4, 5, 6],
    createdAt: 1,
  };
  await max('PATCH', '/tracker', { upserts: { medicines: [medicine] } });
  await setRules([
    { kind: 'medicineMissed', hours: 2 },
    { kind: 'nothingLogged', time: '20:00' },
  ]);
  const at = (time) => sendReminders(config, Date.parse(`2026-06-01T${time}:00-07:00`));

  await at('07:59');
  assert.deepEqual(bodies(), []);
  await at('08:01');
  await at('08:02');
  assert.deepEqual(bodies(), ['max: Vitamin D 1000 IU']);
  await at('10:01');
  assert.equal(
    bodies()[1],
    'landy: Vitamin D was due at 8:00 AM and isn’t marked as taken.',
  );
  await at('20:00');
  assert.equal(bodies()[2], 'landy: Hasn’t logged a pain level today.');
  await at('20:05');
  assert.equal(pushes.length, 3);

  // Logged doses stay quiet the next day.
  await max('PATCH', '/tracker', {
    upserts: {
      doses: [{ ...dose, id: 'x', medicineId: 'm1', slot: '2026-06-02|08:00' }],
    },
  });
  await sendReminders(config, Date.parse('2026-06-02T08:01:00-07:00'));
  await sendReminders(config, Date.parse('2026-06-02T10:01:00-07:00'));
  assert.equal(pushes.length, 3);
});

test('check-ins remind until they’re answered', async () => {
  const { max } = await sharedPair({});
  const checkIn = { enabled: true, mode: 'times', times: ['09:00'], days: [1], since: 1 };
  await max('PATCH', '/tracker', {
    upserts: { labels: [{ id: 'back', name: 'Back pain', color: '#3f6fd8', checkIn }] },
  });
  await sendReminders(config, Date.parse('2026-06-01T09:01:00-04:00'));
  await sendReminders(config, Date.parse('2026-06-02T09:01:00-04:00'));
  assert.deepEqual(bodies(), ['max: How’s the back pain?']);
});

test('the owner can tell someone directly, unless they turned that off', async () => {
  const { max, landy, id, setRules } = await sharedPair({});
  const tell = () => max('POST', `/shares/${id}/tell`, { text: 'Back pain at 6' });
  assert.equal((await max('GET', '/shares')).body.sharedByMe[0].canReach, true);
  assert.equal((await tell()).status, 204);
  assert.equal(pushes[0].title, 'Max wanted you to know');
  assert.equal((await landy('POST', `/shares/${id}/tell`, { text: 'x' })).status, 409);
  await setRules([], { allowsMessages: false });
  assert.equal((await tell()).status, 409);
  assert.equal((await max('PUT', `/shares/${id}/rules`, { rules: [] })).status, 404);
  assert.equal((await setRules([{ kind: 'everything' }])).status, 400);
});

test('someone can share back, and the owner hears when a helper edits', async () => {
  const { max, landy, id } = await sharedPair({ edit: true });
  await landy('POST', `/shares/${id}/back`);
  await landy('POST', `/shares/${id}/back`);
  const { sharedWithMe } = (await max('GET', '/shares')).body;
  assert.deepEqual(
    sharedWithMe.map((s) => [s.name, s.rules]),
    [['Landy', []]],
  );
  await landy('PATCH', `/shares/${id}/log`, { upserts: { painEntries: [entry] } });
  await settle();
  assert.deepEqual(bodies(), ['max: Landy added to your log.']);
});

test('only real push services are accepted, and logging in moves the device', async () => {
  const max = await signUp();
  const register = (request, endpoint) =>
    request('PUT', '/notifications/device', {
      endpoint,
      keys: { p256dh: 'k', auth: 'a' },
    });
  for (const bad of [
    'https://evil.example/x',
    'http://web.push.apple.com/x',
    'https://web.push.apple.com:8443/x',
    'https://web.push.apple.com.evil.example/x',
    'http://127.0.0.1/',
  ])
    assert.equal((await register(max, bad)).status, 400, bad);

  await turnOn(max, 'phone');
  const landy = await signUp('landy@example.com', 'Landy');
  await turnOn(landy, 'phone');
  assert.equal((await max('POST', '/notifications/test')).status, 502);
  assert.equal((await landy('POST', '/notifications/test')).status, 204);
  await landy('POST', '/auth/password', {
    currentPassword: 'correct horse',
    newPassword: 'another long one',
  });
  assert.equal((await landy('POST', '/notifications/test')).status, 502);
});
