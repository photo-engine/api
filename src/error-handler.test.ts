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

test('a client error without a code gets a default one', async () => {
  const app = Fastify();
  app.setErrorHandler(errorHandler);
  app.get('/fail', () => {
    throw Object.assign(new Error('Not here'), { statusCode: 404 });
  });

  const response = await app.inject({ method: 'GET', url: '/fail' });

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.json(), {
    code: 'REQUEST_ERROR',
    message: 'Not here',
  });
});
