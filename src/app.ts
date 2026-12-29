import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import { dbPlugin } from './plugins/db.ts';
import { authRoutes } from './auth/routes.ts';
import { adminRoutes } from './admin/routes.ts';

interface BuildAppOptions {
  databaseUrl: string;
  logger?: boolean;
}

const healthResponseSchema = {
  type: 'object',
  properties: {
    status: { type: 'string' },
  },
  required: ['status'],
} as const;

export function buildApp({
  databaseUrl,
  logger = false,
}: BuildAppOptions): FastifyInstance {
  const app = Fastify({ logger });

  app.register(dbPlugin, { connectionString: databaseUrl });
  app.register(cookie);
  app.register(authRoutes);
  app.register(adminRoutes);

  app.get(
    '/health',
    {
      schema: {
        response: {
          200: healthResponseSchema,
        },
      },
    },
    () => {
      return { status: 'ok' };
    },
  );

  return app;
}
