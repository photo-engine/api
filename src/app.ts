import Fastify, { type FastifyInstance } from 'fastify';

interface BuildAppOptions {
  logger?: boolean;
}

const healthResponseSchema = {
  type: 'object',
  properties: {
    status: { type: 'string' },
  },
  required: ['status'],
} as const;

export function buildApp(
  { logger = false }: BuildAppOptions = {},
): FastifyInstance {
  const app = Fastify({
    logger,
  });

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
