import type { FastifyPluginCallback } from 'fastify';
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from './consts.ts';
import { verifyPassword } from './password.ts';
import { createSession, deleteSession } from './session.ts';

interface LoginBody {
  email: string;
  password: string;
}

interface OwnerRow {
  id: string;
  password_hash: string;
}

const loginSchema = {
  body: {
    type: 'object',
    properties: {
      email: { type: 'string', format: 'email', maxLength: 254 },
      password: { type: 'string', minLength: 1, maxLength: 128 },
    },
    required: ['email', 'password'],
  },
  response: {
    204: { type: 'null' },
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

const logoutSchema = {
  response: {
    204: { type: 'null' },
  },
} as const;

export const authRoutes: FastifyPluginCallback = (app, _options, done) => {
  app.post<{ Body: LoginBody }>(
    '/login',
    {
      schema: loginSchema,
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const { email, password } = request.body;

      const result = await app.db.query<OwnerRow>(
        'SELECT id, password_hash FROM owner WHERE email = $1',
        [email.toLowerCase()],
      );
      const owner = result.rows[0];

      if (!owner) {
        return reply.code(401).send({
          code: 'EMAIL_NOT_FOUND',
          message: 'Unknown email',
        });
      }

      const isValid = await verifyPassword(password, owner.password_hash);

      if (!isValid) {
        return reply.code(401).send({
          code: 'WRONG_PASSWORD',
          message: 'Wrong password',
        });
      }

      const token = await createSession(app.db, owner.id);

      reply.setCookie(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/',
        maxAge: SESSION_TTL_SECONDS,
      });

      return reply.code(204).send();
    },
  );

  app.post('/logout', { schema: logoutSchema }, async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];

    if (token) {
      await deleteSession(app.db, token);
    }

    reply.clearCookie(SESSION_COOKIE, { path: '/' });

    return reply.code(204).send();
  });

  done();
};
