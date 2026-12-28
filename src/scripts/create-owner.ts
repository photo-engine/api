// Creates the single owner account: npm run create-owner
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { DatabaseError, Pool } from 'pg';
import { hashPassword } from '../auth/password.ts';

const MIN_PASSWORD_LENGTH = 15;

// Asks a question in the terminal; with hidden = true the answer is not shown.
async function ask(question: string, hidden = false): Promise<string> {
  const silent = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });
  const terminal = createInterface({
    input: process.stdin,
    output: hidden ? silent : process.stdout,
    terminal: true,
  });

  if (hidden) process.stdout.write(question);
  const answer = await terminal.question(hidden ? '' : question);
  if (hidden) process.stdout.write('\n');

  terminal.close();
  return answer;
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

if (!process.stdin.isTTY) {
  console.error('Run this script in an interactive terminal.');
  process.exit(1);
}

const email = (await ask('Email: ')).trim().toLowerCase();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Invalid email.');
  process.exit(1);
}

const password = await ask('Password: ', true);
const repeated = await ask('Repeat password: ', true);

if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(
    `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
  );
  process.exit(1);
}

if (password !== repeated) {
  console.error('Passwords do not match.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 10_000,
});

try {
  const passwordHash = await hashPassword(password);

  await pool.query('INSERT INTO owner (email, password_hash) VALUES ($1, $2)', [
    email,
    passwordHash,
  ]);

  console.log(`Owner ${email} created.`);
} catch (error) {
  // 23505 = unique_violation: the table already has its single row
  if (error instanceof DatabaseError && error.code === '23505') {
    console.error('Owner already exists.');
  } else {
    console.error(error);
  }
  process.exitCode = 1;
} finally {
  await pool.end();
}
