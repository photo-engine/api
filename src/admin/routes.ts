import type { FastifyPluginCallback } from 'fastify';
import { requireOwner } from '../auth/require-owner.ts';

const meSchema = {
  response: {
    200: {
      type: 'object',
      properties: { email: { type: 'string' } },
      required: ['email'],
    },
    401: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
      },
      required: ['code', 'message'],
    },
  },
} as const;

// Every route registered in this plugin is available to the owner only.
export const adminRoutes: FastifyPluginCallback = (app, _options, done) => {
  app.decorateRequest('owner', null);
  app.addHook('onRequest', requireOwner);

  app.get('/me', { schema: meSchema }, (request) => {
    return { email: request.owner?.email };
  });

  done();
};
