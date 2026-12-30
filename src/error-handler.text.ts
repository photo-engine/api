import assert from 'node:assert/strict';
import { test } from 'node:test';
import Fastify from 'fastify';
import { errorHandler } from './error-handler.ts';

test('a server error does not show its details to the client', async () => {
  const app = Fastify();
  app.setErrorHandler(errorHandler);
  app.get('/fail', () => {
    throw new Error('secret table name');
  });

  const response = await app.inject({ method: 'GET', url: '/fail' });

  assert.equal(response.statusCode, 500);
  assert.equal(response.json<{ code: string }>().code, 'INTERNAL_ERROR');
  assert.ok(!response.body.includes('secret'));
});
