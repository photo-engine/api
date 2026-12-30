import { createHash, randomBytes } from 'node:crypto';
import type { Pool } from 'pg';
import { SESSION_TTL_SECONDS } from './consts.ts';

// A fast hash is fine here: the token is 32 random bytes, it cannot be guessed.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// Saves a new session and returns the token for the cookie.
export async function createSession(
  db: Pool,
  ownerId: string,
): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await db.query(
    `INSERT INTO sessions (owner_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [ownerId, hashToken(token), expiresAt],
  );

  // Clean up on login, so expired rows do not pile up
  await db.query('DELETE FROM sessions WHERE expires_at <= now()');

  return token;
}

export interface SessionOwner {
  id: string;
  email: string;
}

// Returns the owner of an active session, or undefined.
export async function findSessionOwner(
  db: Pool,
  token: string,
): Promise<SessionOwner | undefined> {
  const result = await db.query<SessionOwner>(
    `SELECT owner.id, owner.email
     FROM sessions
     JOIN owner ON owner.id = sessions.owner_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
    [hashToken(token)],
  );

  return result.rows[0];
}

export async function deleteSession(db: Pool, token: string): Promise<void> {
  await db.query('DELETE FROM sessions WHERE token_hash = $1', [
    hashToken(token),
  ]);
}
