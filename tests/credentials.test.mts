import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, newToken, digest, validToken } from '../src/lib/credentials.ts';

test('salted password hashes verify only the original password', async () => {
  const password = 'a long test-only passphrase';
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword('wrong password', first), false);
  assert.equal(await verifyPassword(password, null), false);
  assert.equal(await verifyPassword(password, 'corrupt'), false);
});
test('session tokens are unique and only valid tokens are accepted', () => {
  const first = newToken(), second = newToken();
  assert.ok(validToken(first));
  assert.notEqual(first, second);
  assert.equal(validToken('invalid'), false);
  assert.equal(digest(first).length, 64);
  assert.notEqual(digest(first), first);
});
