import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const MONGODB_URI =
  process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/vitalsync-test';
const sentEmails = [];
const config = {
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

async function signUp(email = 'max@example.com') {
  const request = createClient();
  const res = await request('POST', '/auth/signup', {
    name: 'Max',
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
