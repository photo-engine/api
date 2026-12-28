import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPassword, verifyPassword } from './password.ts';

test('verifyPassword accepts the right password and rejects a wrong one', async () => {
  const stored = await hashPassword('correct horse');

  assert.equal(await verifyPassword('correct horse', stored), true);
  assert.equal(await verifyPassword('wrong horse', stored), false);
});

test('the same password gets a different hash every time', async () => {
  assert.notEqual(await hashPassword('same'), await hashPassword('same'));
});

test('verifyPassword returns false for a malformed stored value', async () => {
  assert.equal(await verifyPassword('any', ''), false);
  assert.equal(await verifyPassword('any', 'salt:abcd'), false);
});
