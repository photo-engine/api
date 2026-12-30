import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { buildApp } from '../app.ts';
import { hashPassword } from './password.ts';
import { hashToken } from './session.ts';
import { SESSION_COOKIE } from './consts.ts';

const email = 'owner@example.com';
const password = 'correct horse battery';

// Replaces app.db.query, so the tests need no real database.
async function buildTestApp(t: TestContext) {
  const app = buildApp({
    databaseUrl: 'postgres://user:pass@localhost:5432/test',
  });
  t.after(() => app.close());
  await app.ready();

  const passwordHash = await hashPassword(password);
  t.mock.method(app.db, 'query', (_sql: string, values?: string[]) =>
    Promise.resolve({
      rows:
        values?.[0] === email ? [{ id: '1', password_hash: passwordHash }] : [],
    }),
  );

  return app;
}

const cases = [
  { name: 'right password', body: { email, password }, status: 204 },
  {
    name: 'email in upper case',
    body: { email: email.toUpperCase(), password },
    status: 204,
  },
  {
    name: 'wrong password',
    body: { email, password: 'wrong' },
    status: 401,
    code: 'WRONG_PASSWORD',
  },
  {
    name: 'unknown email',
    body: { email: 'other@example.com', password },
    status: 401,
    code: 'EMAIL_NOT_FOUND',
  },
  {
    name: 'no password',
    body: { email },
    status: 400,
    code: 'FST_ERR_VALIDATION',
  },
];

for (const { name, body, status, code } of cases) {
  test(`POST /login with ${name} replies ${status}`, async (t) => {
    const app = await buildTestApp(t);

    const response = await app.inject({
      method: 'POST',
      url: '/login',
      payload: body,
    });

    assert.equal(response.statusCode, status);
    if (code) assert.equal(response.json<{ code: string }>().code, code);
  });
}

test('POST /login sets a protected cookie and stores only the token hash', async (t) => {
  const app = await buildTestApp(t);
  const query = t.mock.method(app.db, 'query');

  const response = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { email, password },
  });

  const cookie = response.cookies[0];
  assert.ok(cookie);
  assert.equal(cookie.name, SESSION_COOKIE);
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.secure, true);
  assert.equal(cookie.sameSite, 'Strict');

  const insertValues = query.mock.calls[1]?.arguments[1] as unknown as string[];
  assert.equal(insertValues[1], hashToken(cookie.value));
});

test('POST /login sets no cookie when the password is wrong', async (t) => {
  const app = await buildTestApp(t);

  const response = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { email, password: 'wrong' },
  });

  assert.equal(response.cookies.length, 0);
});

test('POST /logout deletes the session and clears the cookie', async (t) => {
  const app = await buildTestApp(t);
  const query = t.mock.method(app.db, 'query');

  const response = await app.inject({
    method: 'POST',
    url: '/logout',
    cookies: { [SESSION_COOKIE]: 'some-token' },
  });

  assert.equal(response.statusCode, 204);
  assert.deepEqual(query.mock.calls[0]?.arguments[1], [
    hashToken('some-token'),
  ]);
  assert.equal(response.cookies[0]?.name, SESSION_COOKIE);
  assert.equal(response.cookies[0]?.value, '');
});

test('POST /logout without a cookie replies 204', async (t) => {
  const app = await buildTestApp(t);
  const query = t.mock.method(app.db, 'query');

  const response = await app.inject({ method: 'POST', url: '/logout' });

  assert.equal(response.statusCode, 204);
  assert.equal(query.mock.callCount(), 0);
});

test('POST /login replies 429 after 5 attempts in a minute', async (t) => {
  const app = await buildTestApp(t);
  const attempt = () =>
    app.inject({
      method: 'POST',
      url: '/login',
      payload: { email, password: 'wrong' },
    });

  for (let i = 0; i < 5; i++) {
    assert.equal((await attempt()).statusCode, 401);
  }

  const blocked = await attempt();
  assert.equal(blocked.statusCode, 429);
  assert.ok(blocked.headers['retry-after']);
  assert.equal(blocked.json<{ code: string }>().code, 'TOO_MANY_ATTEMPTS');
});
