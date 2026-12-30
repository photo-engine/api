import { randomBytes } from 'node:crypto';
import type { TestContext } from 'node:test';
import { runner } from 'node-pg-migrate';
import { Pool } from 'pg';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

// Options for tests that need Postgres: skipped when no test database is set.
export const needsDatabase = {
  skip: testDatabaseUrl ? false : 'TEST_DATABASE_URL is not set',
};

// Creates a private schema with all migrations applied and drops it after the test.
// Tests never touch the public schema or each other, so they can run in parallel.
export async function createTestDatabase(t: TestContext) {
  if (!testDatabaseUrl) throw new Error('TEST_DATABASE_URL is not set');

  const schema = `test_${randomBytes(8).toString('hex')}`;
  const url = new URL(testDatabaseUrl);
  url.searchParams.set('options', `-c search_path=${schema}`);
  const databaseUrl = url.toString();

  const db = new Pool({ connectionString: databaseUrl, max: 2 });
  t.after(async () => {
    await db.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await db.end();
  });

  await runner({
    databaseUrl,
    dir: 'migrations',
    direction: 'up',
    migrationsTable: 'pgmigrations',
    schema,
    createSchema: true,
    // Schemas are separate, so parallel tests do not need the migration lock
    noLock: true,
    log: () => undefined,
  });

  return { db, databaseUrl };
}
