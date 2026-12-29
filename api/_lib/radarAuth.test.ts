import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getExpectedRadarPin,
  handleVerifyRadarPin,
  isValidRadarPin,
  timingSafeStringEqual,
} from './radarAuth.js';
import { createInMemoryRateLimiter, getClientIpFromHeaders } from './rateLimit.js';

test('radarAuth validates default server PIN and ADMIN_PIN override in constant time', async () => {
  assert.equal(getExpectedRadarPin({}), '5427');
  assert.equal(isValidRadarPin('5427', {}), true);
  assert.equal(isValidRadarPin('0000', {}), false);

  assert.equal(getExpectedRadarPin({ ADMIN_PIN: '9988' }), '9988');
  assert.equal(isValidRadarPin('9988', { ADMIN_PIN: '9988' }), true);
  assert.equal(isValidRadarPin('5427', { ADMIN_PIN: '9988' }), false);

  assert.equal(timingSafeStringEqual('abc', 'abc'), true);
  assert.equal(timingSafeStringEqual('abc', 'abd'), false);
  assert.equal(timingSafeStringEqual('abc', 'ab'), false);

  const ok = await handleVerifyRadarPin({ pin: '5427' }, { env: {} });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body, { ok: true });

  const denied = await handleVerifyRadarPin({ pin: '1111' }, { env: {} });
  assert.equal(denied.status, 401);
  assert.equal(denied.body.ok, false);
});

test('createInMemoryRateLimiter blocks requests over window limit and recovers after window', () => {
  const limiter = createInMemoryRateLimiter({ windowMs: 1000, maxRequests: 2 });
  assert.equal(limiter.check('1.2.3.4', 100).allowed, true);
  assert.equal(limiter.check('1.2.3.4', 200).allowed, true);
  const blocked = limiter.check('1.2.3.4', 300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  // Different IP is unaffected
  assert.equal(limiter.check('5.6.7.8', 300).allowed, true);
  // After window expires, IP is allowed again
  assert.equal(limiter.check('1.2.3.4', 1200).allowed, true);
});

test('getClientIpFromHeaders reads first forwarded IP safely', () => {
  assert.equal(getClientIpFromHeaders({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' }), '203.0.113.10');
  assert.equal(getClientIpFromHeaders({ 'x-real-ip': '198.51.100.4' }), '198.51.100.4');
  assert.equal(getClientIpFromHeaders({}, '127.0.0.1'), '127.0.0.1');
});
