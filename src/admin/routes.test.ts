import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { buildApp } from '../app.ts';
import { SESSION_COOKIE } from '../auth/consts.ts';
import { hashToken } from '../auth/session.ts';

const token = 'valid-token';

// Replaces app.db.query: only the hash of the valid token finds the owner.
async function buildTestApp(t: TestContext) {
  const app = buildApp({
    databaseUrl: 'postgres://user:pass@localhost:5432/test',
  });
  t.after(() => app.close());
  await app.ready();

  t.mock.method(app.db, 'query', (_sql: string, values: string[]) =>
    Promise.resolve({
      rows:
        values[0] === hashToken(token)
          ? [{ id: '1', email: 'owner@example.com' }]
          : [],
    }),
  );
  return app;
}

test('GET /me with an active session replies with the owner email', async (t) => {
  const app = await buildTestApp(t);

  const response = await app.inject({
    method: 'GET',
    url: '/me',
    cookies: { [SESSION_COOKIE]: token },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { email: 'owner@example.com' });
});

test('GET /me without a cookie replies 401', async (t) => {
  const app = await buildTestApp(t);

  const response = await app.inject({ method: 'GET', url: '/me' });

  assert.equal(response.statusCode, 401);
});

test('GET /me with an unknown token replies 401', async (t) => {
  const app = await buildTestApp(t);

  const response = await app.inject({
    method: 'GET',
    url: '/me',
    cookies: { [SESSION_COOKIE]: 'other-token' },
  });

  assert.equal(response.statusCode, 401);
});

test('GET /health stays public', async (t) => {
  const app = await buildTestApp(t);

  const response = await app.inject({ method: 'GET', url: '/health' });

  assert.equal(response.statusCode, 200);
});
