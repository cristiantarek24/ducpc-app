// Tests for the API rate limiter, with an injected clock.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter, clientKey, resetRateLimits } from '../rate-limit.js';

function fakeReq(ip = '10.0.0.1') {
  return { ip, socket: { remoteAddress: ip }, headers: {} };
}

function fakeRes() {
  const res = { statusCode: 200, headers: {}, body: null };
  res.setHeader = (key, value) => {
    res.headers[key.toLowerCase()] = String(value);
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  return res;
}

test('requests over the limit are refused with a retry time', () => {
  resetRateLimits();
  let clock = 1_000_000;
  const limiter = createRateLimiter({ name: 'test-block', windowMs: 60_000, max: 2, now: () => clock });
  let passed = 0;
  const next = () => {
    passed += 1;
  };

  const first = fakeRes();
  limiter(fakeReq(), first, next);
  const second = fakeRes();
  limiter(fakeReq(), second, next);
  assert.equal(passed, 2);
  assert.equal(first.headers['x-ratelimit-limit'], '2');
  assert.equal(first.headers['x-ratelimit-remaining'], '1');
  assert.equal(second.headers['x-ratelimit-remaining'], '0');

  const third = fakeRes();
  limiter(fakeReq(), third, next);
  assert.equal(passed, 2, 'the handler did not run');
  assert.equal(third.statusCode, 429);
  assert.equal(third.headers['retry-after'], '60');
  assert.match(third.body.error, /Too many requests/);
});

test('the window reopens once it has passed', () => {
  resetRateLimits();
  let clock = 5_000_000;
  const limiter = createRateLimiter({ name: 'test-window', windowMs: 30_000, max: 1, now: () => clock });
  let passed = 0;
  const next = () => {
    passed += 1;
  };

  limiter(fakeReq(), fakeRes(), next);
  const blocked = fakeRes();
  limiter(fakeReq(), blocked, next);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers['retry-after'], '30');

  clock += 29_000;
  const stillBlocked = fakeRes();
  limiter(fakeReq(), stillBlocked, next);
  assert.equal(stillBlocked.statusCode, 429);

  clock += 2_000;
  const allowed = fakeRes();
  limiter(fakeReq(), allowed, next);
  assert.equal(allowed.statusCode, 200);
  assert.equal(passed, 2);
});

test('different clients and different buckets keep separate counters', () => {
  resetRateLimits();
  const clock = 9_000_000;
  const apiLimiter = createRateLimiter({ name: 'test-api', windowMs: 60_000, max: 1, now: () => clock });
  const authLimiter = createRateLimiter({ name: 'test-auth', windowMs: 60_000, max: 1, now: () => clock });

  apiLimiter(fakeReq('1.1.1.1'), fakeRes(), () => {});
  const sameClient = fakeRes();
  apiLimiter(fakeReq('1.1.1.1'), sameClient, () => {});
  assert.equal(sameClient.statusCode, 429);

  const otherClient = fakeRes();
  apiLimiter(fakeReq('2.2.2.2'), otherClient, () => {});
  assert.equal(otherClient.statusCode, 200);

  const otherBucket = fakeRes();
  authLimiter(fakeReq('1.1.1.1'), otherBucket, () => {});
  assert.equal(otherBucket.statusCode, 200);
});

test('a custom key function is used when one is given', () => {
  resetRateLimits();
  const limiter = createRateLimiter({
    name: 'test-key',
    windowMs: 60_000,
    max: 1,
    now: () => 12_000_000,
    keyFn: (req) => req.headers['x-member'] || 'anonymous',
  });

  const req = { headers: { 'x-member': 'mina' }, socket: {} };
  limiter(req, fakeRes(), () => {});
  const blocked = fakeRes();
  limiter(req, blocked, () => {});
  assert.equal(blocked.statusCode, 429);

  const otherMember = { headers: { 'x-member': 'someone-else' }, socket: {} };
  const allowed = fakeRes();
  limiter(otherMember, allowed, () => {});
  assert.equal(allowed.statusCode, 200);
});

test('the client key falls back when the address is missing', () => {
  assert.equal(clientKey({ ip: '3.3.3.3' }), '3.3.3.3');
  assert.equal(clientKey({ socket: { remoteAddress: '4.4.4.4' } }), '4.4.4.4');
  assert.equal(clientKey({}), 'unknown');
});
