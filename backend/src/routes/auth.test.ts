import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { getAuthCookieOptions, signAuthToken, verifyAuthToken } from '../utils/jwt.js';

test('signAuthToken and verifyAuthToken round-trip payload', () => {
  const token = signAuthToken({ sub: 'user-123', email: 'test@example.com' });
  const payload = verifyAuthToken(token);
  assert.equal(payload.sub, 'user-123');
  assert.equal(payload.email, 'test@example.com');
});

test('verifyAuthToken rejects tampered token', () => {
  const token = signAuthToken({ sub: 'user-123', email: 'test@example.com' });
  const tampered = `${token.slice(0, -4)}xxxx`;
  assert.throws(() => verifyAuthToken(tampered));
});

test('getAuthCookieOptions enforces httpOnly and sameSite CSRF protection', () => {
  const options = getAuthCookieOptions();
  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, 'lax');
  assert.equal(options.path, '/');
});

test('bcrypt password hashing validates matching and rejects wrong password', async () => {
  const hash = await bcrypt.hash('StrongPass123!', 10);
  assert.notEqual(hash, 'StrongPass123!');
  assert.equal(await bcrypt.compare('StrongPass123!', hash), true);
  assert.equal(await bcrypt.compare('WrongPassword', hash), false);
});
