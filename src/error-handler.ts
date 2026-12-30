import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

// Client errors (4xx) keep their message; details of server errors go only to the log.
export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const statusCode = error.statusCode ?? 500;

  if (statusCode < 500) {
    return reply.code(statusCode).send(error);
  }

  request.log.error(error);

  return reply.code(500).send({
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong',
  });
}
