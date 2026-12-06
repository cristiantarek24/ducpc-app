// API-key verification: signature construction and the success/failure paths,
// against a local stub that plays Codeforces.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { signRequest, sortedParamString, redact, verifyOwnership } from '../cfkey.js';

process.env.CF_KEY_MIN_INTERVAL_MS = '0';

test('signature matches the worked example in the Codeforces docs', () => {
  const sig = signRequest('contest.hacks', { contestId: 566 }, 'yyy', '123456');
  const expected =
    '123456' + crypto.createHash('sha512').update('123456/contest.hacks?contestId=566#yyy').digest('hex');
  assert.equal(sig, expected);
  assert.equal(sig.length, 6 + 128);
});

test('parameters are sorted by name and encoded', () => {
  assert.equal(sortedParamString({ b: '2', a: 'x y', apiKey: 'k' }), 'a=x%20y&apiKey=k&b=2');
});

test('redact removes key and secret from any text', () => {
  const out = redact('failed with abcd1234 and s3cretvalue here', ['abcd1234', 's3cretvalue']);
  assert.ok(!out.includes('abcd1234') && !out.includes('s3cretvalue'));
});

function stub(handler) {
  return new Promise((resolve) => {
    const seen = [];
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://x');
      seen.push(url);
      const body = handler(url);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    });
    server.listen(0, '127.0.0.1', () =>
      resolve({ base: `http://127.0.0.1:${server.address().port}/api`, seen, close: () => server.close() })
    );
  });
}

const sub = (handle, source) => ({
  id: 1, contestId: 4, author: { members: [{ handle }] }, problem: { contestId: 4, index: 'A' },
  verdict: 'OK', ...(source ? { source } : {}),
});

test('sources for the handle -> verified; request is correctly signed', async () => {
  const s = await stub(() => ({ status: 'OK', result: [sub('Mina', 'int main(){}')] }));
  const r = await verifyOwnership({ handle: 'Mina', key: 'KEY12345', secret: 'SECRET99', base: s.base });
  s.close();
  assert.equal(r.status, 'verified');
  const q = s.seen[0].searchParams;
  assert.equal(q.get('includeSources'), 'true');
  assert.equal(q.get('apiKey'), 'KEY12345');
  assert.ok(!s.seen[0].search.includes('SECRET99'), 'secret never goes on the wire');
  const apiSig = q.get('apiSig');
  const params = {};
  for (const [k, v] of q) if (k !== 'apiSig') params[k] = v;
  assert.equal(apiSig, signRequest('user.status', params, 'SECRET99', apiSig.slice(0, 6)));
});

test('FAILED answer -> mismatch, and the message carries no secret', async () => {
  const s = await stub(() => ({ status: 'FAILED', comment: 'apiKey: Incorrect signature for KEY12345 SECRET99' }));
  const r = await verifyOwnership({ handle: 'Mina', key: 'KEY12345', secret: 'SECRET99', base: s.base });
  s.close();
  assert.equal(r.status, 'mismatch');
  assert.ok(!JSON.stringify(r).includes('KEY12345') && !JSON.stringify(r).includes('SECRET99'));
});

test('OK but sources silently omitted -> mismatch (not verified)', async () => {
  const s = await stub(() => ({ status: 'OK', result: [sub('Mina')] }));
  const r = await verifyOwnership({ handle: 'Mina', key: 'KEY12345', secret: 'SECRET99', base: s.base });
  s.close();
  assert.equal(r.status, 'mismatch');
});

test('sources only for some other handle -> mismatch', async () => {
  const s = await stub(() => ({ status: 'OK', result: [sub('Someone', 'code')] }));
  const r = await verifyOwnership({ handle: 'Mina', key: 'KEY12345', secret: 'SECRET99', base: s.base });
  s.close();
  assert.equal(r.status, 'mismatch');
});

test('empty account -> no_submissions (caller falls back to profile code)', async () => {
  const s = await stub(() => ({ status: 'OK', result: [] }));
  const r = await verifyOwnership({ handle: 'Mina', key: 'KEY12345', secret: 'SECRET99', base: s.base });
  s.close();
  assert.equal(r.status, 'no_submissions');
});

test('network failure -> error with no secret in it', async () => {
  const r = await verifyOwnership({ handle: 'Mina', key: 'KEY12345', secret: 'SECRET99', base: 'http://127.0.0.1:1/api' });
  assert.equal(r.status, 'error');
  assert.ok(!JSON.stringify(r).includes('SECRET99'));
});

test('missing key or secret is refused before any request', async () => {
  const r = await verifyOwnership({ handle: 'Mina', key: '', secret: 'x', base: 'http://127.0.0.1:1/api' });
  assert.equal(r.status, 'error');
});
