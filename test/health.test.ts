import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';

test('GET /health replies 200 with status ok', async (t) => {
  const app = buildApp();
  t.after(() => app.close());

  // inject() sends a fake HTTP request straight to the app: no port, no network.
  const response = await app.inject({ method: 'GET', url: '/health' });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: 'ok' });
});

test('unknown route replies 404', async (t) => {
  const app = buildApp();
  t.after(() => app.close());

  const response = await app.inject({ method: 'GET', url: '/does-not-exist' });

  assert.equal(response.statusCode, 404);
});
