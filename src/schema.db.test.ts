import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTestDatabase, needsDatabase } from './test-utils/database.ts';

// Postgres error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
const UNIQUE_VIOLATION = { code: '23505' };
const CHECK_VIOLATION = { code: '23514' };

test('a title without English is rejected', needsDatabase, async (t) => {
  const { db } = await createTestDatabase(t);

  await assert.rejects(
    db.query(
      `INSERT INTO session_types (title, slug, position)
       VALUES ('{"uk": "Портрет"}', 'portrait', 1)`,
    ),
    CHECK_VIOLATION,
  );
});

test('a photo cannot be added to a series twice', needsDatabase, async (t) => {
  const { db } = await createTestDatabase(t);
  await db.query(`
    INSERT INTO session_types (title, slug, position)
    VALUES ('{"en": "Portrait"}', 'portrait', 1);
    INSERT INTO series (title, shot_on, slug, session_type_id, position)
    SELECT '{"en": "Anna"}', '2026-12-01', 'anna', id, 1 FROM session_types;
    INSERT INTO photos (file_key, width, height) VALUES ('a', 100, 100);
    INSERT INTO series_photos (series_id, photo_id, position)
    SELECT series.id, photos.id, 1 FROM series, photos;
  `);

  await assert.rejects(
    db.query(
      `INSERT INTO series_photos (series_id, photo_id, position)
       SELECT series.id, photos.id, 2 FROM series, photos`,
    ),
    UNIQUE_VIOLATION,
  );
});

test('a second owner is rejected', needsDatabase, async (t) => {
  const { db } = await createTestDatabase(t);
  const insert = 'INSERT INTO owner (email, password_hash) VALUES ($1, $2)';
  await db.query(insert, ['first@example.com', 'hash']);

  await assert.rejects(
    db.query(insert, ['second@example.com', 'hash']),
    UNIQUE_VIOLATION,
  );
});
