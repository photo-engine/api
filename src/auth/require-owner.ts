import type { FastifyReply, FastifyRequest } from 'fastify';
import { SESSION_COOKIE } from './consts.ts';
import { findSessionOwner, type SessionOwner } from './session.ts';

// Tells TypeScript that request.owner exists
declare module 'fastify' {
  interface FastifyRequest {
    owner: SessionOwner | null;
  }
}

// onRequest hook: lets the request through only with an active session.
export async function requireOwner(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const token = request.cookies[SESSION_COOKIE];
  const owner = token
    ? await findSessionOwner(request.server.db, token)
    : undefined;

  if (!owner) {
    return reply.code(401).send({
      code: 'NOT_AUTHENTICATED',
      message: 'Please log in',
    });
  }

  request.owner = owner;
}
