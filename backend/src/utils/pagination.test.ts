import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeCursor,
  encodeCursor,
  isValidObjectId,
  parsePageLimit,
} from './pagination.js';

test('parsePageLimit bounds values between 1 and maxLimit', () => {
  assert.equal(parsePageLimit(undefined, 30, 100), 30);
  assert.equal(parsePageLimit('0', 30, 100), 30);
  assert.equal(parsePageLimit('500', 30, 100), 100);
  assert.equal(parsePageLimit('25', 30, 100), 25);
});

test('encodeCursor and decodeCursor round-trip valid timestamp + ObjectId', () => {
  const now = new Date('2026-12-23T04:00:00.000Z');
  const id = '507f1f77bcf86cd799439011';
  const cursor = encodeCursor(now, id);
  const decoded = decodeCursor(cursor);
  assert.ok(decoded);
  assert.equal(decoded.createdAt.toISOString(), now.toISOString());
  assert.equal(decoded.id, id);
});

test('decodeCursor rejects malformed cursor', () => {
  assert.equal(decodeCursor('not-a-valid-cursor'), null);
});

test('isValidObjectId validates MongoDB ObjectIds', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('invalid-id'), false);
});
