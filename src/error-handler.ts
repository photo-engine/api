import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

// Every error response has this shape, so clients can parse errors in one place.
export const errorSchema = {
  type: 'object',
  properties: {
    code: { type: 'string' },
    message: { type: 'string' },
  },
  required: ['code', 'message'],
} as const;

// Client errors (4xx) keep their message; details of server errors go only to the log.
export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const statusCode = error.statusCode ?? 500;

  if (statusCode < 500) {
    return reply.code(statusCode).send({
      // The rate limit error has no code of its own; other plugins may omit it too
      code:
        statusCode === 429
          ? 'TOO_MANY_ATTEMPTS'
          : error.code || 'REQUEST_ERROR',
      message: error.message,
    });
  }

  request.log.error(error);

  return reply.code(500).send({
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong',
  });
}
