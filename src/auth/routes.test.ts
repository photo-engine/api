import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { buildApp } from '../app.ts';
import { hashPassword } from './password.ts';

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
  t.mock.method(app.db, 'query', (_sql: string, values: string[]) =>
    Promise.resolve({
      rows:
        values[0] === email ? [{ id: '1', password_hash: passwordHash }] : [],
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
  { name: 'no password', body: { email }, status: 400 },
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
