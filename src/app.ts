import type { FastifyInstance } from 'fastify';

/**
 * Creates and configures the Fastify app without starting the HTTP server.
 *
 * - Tests call buildApp() and send fake requests with app.inject().
 * - server.ts calls buildApp() and then starts listening on a port.
 */
export function buildApp(): FastifyInstance {
  // TODO(1): Create a Fastify instance.
  //   Later server.ts will need logging and tests will not:
  //   add an options parameter so the caller decides (e.g. { logger: true }).

  // TODO(2): Register GET /health that replies 200 with { status: 'ok' }.
  //   Give the route a response schema for 200. The OpenAPI spec will be
  //   generated from route schemas later, and Fastify uses the response schema
  //   to serialize faster and to drop fields that are not in the schema.
  //   Docs: https://fastify.dev/docs/latest/Reference/Routes/
  //         https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/

  // TODO(3): Return the instance. Do not call listen() here. Why not?

  throw new Error('Not implemented');
}
