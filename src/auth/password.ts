import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 32;
// Cost settings from the OWASP list: about 16 MB of memory per hash.
const SCRYPT_OPTIONS = { N: 2 ** 14, r: 8, p: 5 };

// scrypt uses a callback; this wraps it in a Promise so we can await it.
function deriveKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt);
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;

  const expected = Buffer.from(hash, 'hex');
  // timingSafeEqual throws if the lengths differ
  if (expected.length !== KEY_LENGTH) return false;

  const key = await deriveKey(password, salt);
  return timingSafeEqual(key, expected);
}
