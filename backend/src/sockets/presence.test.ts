import assert from 'node:assert/strict';
import test from 'node:test';
import { PresenceTracker } from './presence.js';

test('PresenceTracker supports multiple tabs and emits only on 0<->1 transitions', () => {
  const tracker = new PresenceTracker();

  assert.equal(tracker.isOnline('u1'), false);
  // First tab connects: 0 -> 1 (transition!)
  assert.equal(tracker.addConnection('u1', 'sock-1'), true);
  assert.equal(tracker.isOnline('u1'), true);
  assert.equal(tracker.getConnectionCount('u1'), 1);

  // Second tab connects: 1 -> 2 (no transition)
  assert.equal(tracker.addConnection('u1', 'sock-2'), false);
  assert.equal(tracker.getConnectionCount('u1'), 2);

  // First tab closes: 2 -> 1 (still online, no transition)
  assert.equal(tracker.removeConnection('u1', 'sock-1'), false);
  assert.equal(tracker.isOnline('u1'), true);

  // Last tab closes: 1 -> 0 (offline transition!)
  assert.equal(tracker.removeConnection('u1', 'sock-2'), true);
  assert.equal(tracker.isOnline('u1'), false);
  assert.equal(tracker.getConnectionCount('u1'), 0);
});
