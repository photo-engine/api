// Entry point: `npm run dev` / `npm start` run this file.

import { buildApp } from './app.ts';

const rawPort = process.env.PORT ?? '3000';
const port = Number(rawPort);
const host = process.env.HOST ?? '0.0.0.0';

if (!Number.isInteger(port) || port <= 0 || port >= 65536) {
  console.error(
    `Invalid PORT "${rawPort}": expected an integer between 1 and 65535.`,
  );
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const app = buildApp({ databaseUrl, logger: true });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info(`${signal} received, shutting down`);
    app.close().catch((error: unknown) => {
      app.log.error(error, 'Error during shutdown');
      process.exit(1);
    });
  });
}

try {
  await app.ready();
  // Fail fast: a wrong DATABASE_URL should stop the start, not the first request.
  await app.db.query('SELECT 1');
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
