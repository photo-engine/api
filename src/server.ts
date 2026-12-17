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

const app = buildApp({ logger: true });

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
