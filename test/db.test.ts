import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';

test('db plugin adds app.db and closes the pool with the app', async () => {
  const app = buildApp({
    databaseUrl: 'postgres://user:pass@localhost:5432/test',
  });
  await app.ready();

  assert.ok(app.hasDecorator('db'));
  assert.equal(app.db.ended, false);

  await app.close();

  assert.equal(app.db.ended, true);
});
