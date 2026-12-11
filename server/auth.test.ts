import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './auth.ts';

test('hashPassword generates salted hash and verifyPassword validates correctly', () => {
  const hash1 = hashPassword('MySecurePass123!');
  const hash2 = hashPassword('MySecurePass123!');

  assert.notEqual(hash1, hash2);
  assert.equal(verifyPassword('MySecurePass123!', hash1), true);
  assert.equal(verifyPassword('WrongPassword', hash1), false);
  assert.equal(verifyPassword('MySecurePass123!', 'malformed'), false);
});

test('generateSessionToken and hashSessionToken produce deterministic HMAC digests', () => {
  const token = generateSessionToken();
  assert.equal(token.length, 64);
  assert.equal(hashSessionToken(token), hashSessionToken(token));
  assert.notEqual(hashSessionToken(token), token);
});
