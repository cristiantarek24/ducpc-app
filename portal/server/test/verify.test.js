// Handle ownership verification: the pure parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newToken,
  normalizeField,
  tokenPresent,
  inspectProfile,
  tokenExpired,
  TOKEN_TTL_MS,
} from '../verify.js';

test('a token is readable and hard to confuse with another', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const token = newToken();
    assert.match(token, /^ICPC-[A-HJ-NP-Z2-9]{6}$/);
    assert.ok(!/[IO01]/.test(token.slice(5)), 'no I, O, 0 or 1 to mistype');
    seen.add(token);
  }
  assert.ok(seen.size > 190, 'tokens are random, not a counter');
});

test('the comparison ignores case, spaces and hyphens', () => {
  assert.equal(normalizeField('icpc 7k3q2m'), 'ICPC7K3Q2M');
  assert.equal(normalizeField(' ICPC-7K3Q2M '), 'ICPC7K3Q2M');
  assert.equal(normalizeField(undefined), '');
});

test('the token is found in any editable profile field', () => {
  assert.equal(tokenPresent({ firstName: 'ICPC-7K3Q2M' }, 'ICPC-7K3Q2M'), true);
  assert.equal(tokenPresent({ firstName: 'Ahmed ICPC7K3Q2M' }, 'ICPC-7K3Q2M'), true);
  assert.equal(tokenPresent({ organization: 'icpc 7k3q2m' }, 'ICPC-7K3Q2M'), true);
  assert.equal(tokenPresent({ lastName: 'ICPC-7K3Q2M' }, 'ICPC-7K3Q2M'), true);
});

test('a missing or different token does not verify', () => {
  assert.equal(tokenPresent({ firstName: 'Ahmed' }, 'ICPC-7K3Q2M'), false);
  assert.equal(tokenPresent({ firstName: 'ICPC-AAAAAA' }, 'ICPC-7K3Q2M'), false);
  assert.equal(tokenPresent(null, 'ICPC-7K3Q2M'), false);
  assert.equal(tokenPresent({ firstName: 'Ahmed' }, ''), false);
});

test('the report says what Codeforces actually holds', () => {
  const report = inspectProfile(
    { firstName: 'Ahmed', lastName: 'Somael', organization: 'Damanhour University' },
    'ICPC-7K3Q2M'
  );
  assert.equal(report.matched, false);
  assert.equal(report.firstName, 'Ahmed');
  assert.equal(report.organization, 'Damanhour University');
});

test('a token stops being accepted after half an hour', () => {
  const created = Date.parse('2026-12-06T14:00:00Z');
  const expires = new Date(created + TOKEN_TTL_MS);
  assert.equal(tokenExpired(expires, created), false, 'valid right after it was issued');
  assert.equal(tokenExpired(expires, created + TOKEN_TTL_MS - 1), false, 'valid a millisecond before it runs out');
  assert.equal(tokenExpired(expires, created + TOKEN_TTL_MS), true, 'expired the moment it runs out');
  assert.equal(tokenExpired(expires, created + TOKEN_TTL_MS + 60_000), true, 'still expired a minute later');
  assert.equal(tokenExpired(null, created), true, 'no expiry recorded means not usable');
  assert.equal(tokenExpired('not a date', created), true);
});
