import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Pool } from 'pg';
import { buildApp } from '../app.ts';
import { createTestDatabase, needsDatabase } from '../test-utils/database.ts';
import { SESSION_COOKIE } from './consts.ts';
import { hashPassword } from './password.ts';
import { createSession, findSessionOwner } from './session.ts';

const email = 'owner@example.com';
const password = 'correct horse battery';

async function createOwner(db: Pool): Promise<string> {
  const result = await db.query<{ id: string }>(
    'INSERT INTO owner (email, password_hash) VALUES ($1, $2) RETURNING id',
    [email, await hashPassword(password)],
  );
  const owner = result.rows[0];
  assert.ok(owner);
  return owner.id;
}

async function expireAllSessions(db: Pool) {
  await db.query(
    `UPDATE sessions
     SET created_at = now() - interval '2 days',
         expires_at = now() - interval '1 day'`,
  );
}

test('login, /me and logout work together', needsDatabase, async (t) => {
  const { db, databaseUrl } = await createTestDatabase(t);
  await createOwner(db);
  const app = buildApp({ databaseUrl });
  t.after(() => app.close());

  const login = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { email, password },
  });
  assert.equal(login.statusCode, 204);

  const cookie = login.cookies[0];
  assert.ok(cookie);
  const cookies = { [SESSION_COOKIE]: cookie.value };

  const me = await app.inject({ method: 'GET', url: '/me', cookies });
  assert.equal(me.statusCode, 200);
  assert.deepEqual(me.json(), { email });

  const logout = await app.inject({ method: 'POST', url: '/logout', cookies });
  assert.equal(logout.statusCode, 204);

  // The old cookie must be useless after logout
  const afterLogout = await app.inject({ method: 'GET', url: '/me', cookies });
  assert.equal(afterLogout.statusCode, 401);
});

test('an expired session is not accepted', needsDatabase, async (t) => {
  const { db } = await createTestDatabase(t);
  const token = await createSession(db, await createOwner(db));
  assert.equal((await findSessionOwner(db, token))?.email, email);

  await expireAllSessions(db);

  assert.equal(await findSessionOwner(db, token), undefined);
});

test('login deletes only expired sessions', needsDatabase, async (t) => {
  const { db } = await createTestDatabase(t);
  const ownerId = await createOwner(db);
  const expired = await createSession(db, ownerId);
  await expireAllSessions(db);
  const active = await createSession(db, ownerId);

  const newest = await createSession(db, ownerId);

  const result = await db.query('SELECT id FROM sessions');
  assert.equal(result.rowCount, 2);
  assert.equal(await findSessionOwner(db, expired), undefined);
  assert.ok(await findSessionOwner(db, active));
  assert.ok(await findSessionOwner(db, newest));
});
