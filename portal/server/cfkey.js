// Codeforces API-key verification (v8).
//
// The member creates an API key on https://codeforces.com/settings/api and
// pastes the key + secret once. The server uses them for exactly one signed
// request and then throws them away: they are never written to the database,
// never logged, and never echoed back in an error message.
//
// Why the signed request proves ownership: the docs for user.status say
// includeSources is "only available when requested for your own account".
// So a signed user.status call for handle H that comes back with sources for H
// proves the key pair belongs to H. Everything else - a FAILED answer, or an OK
// answer with no sources anywhere - is treated as "not proven", because we
// cannot tell those two apart from the outside, and a wrong "verified" is much
// worse than asking the member to use the profile-code method.
//
// Reference: https://codeforces.com/apiHelp (apiSig section).

import crypto from 'node:crypto';

const DEFAULT_BASE = () => String(process.env.CF_API_BASE || 'https://codeforces.com/api').replace(/\/+$/, '');

// One signed request per method, and never more than one every two seconds:
// that is Codeforces' documented limit for the whole API.
const minInterval = () => Number(process.env.CF_KEY_MIN_INTERVAL_MS ?? 2000);
let lastCallAt = 0;
let queue = Promise.resolve();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The documented encoding: sort by name, then by value; both sides encoded the
// same way URLSearchParams encodes a query string.
export function sortedParamString(params = {}) {
  return Object.keys(params)
    .sort()
    .map((name) => `${encodeURIComponent(name)}=${encodeURIComponent(String(params[name]))}`)
    .join('&');
}

// apiSig = <rand><sha512Hex("<rand>/<method>?<sorted params>#<secret>")>
// `rand` is six characters and may be anything; it only has to be unique enough
// that two identical requests do not share a signature.
export function signRequest(method, params, secret, rand = randomPrefix()) {
  const body = sortedParamString(params);
  const payload = `${rand}/${method}?${body}#${secret}`;
  const hash = crypto.createHash('sha512').update(payload, 'utf8').digest('hex');
  return `${rand}${hash}`;
}

export function randomPrefix() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) out += alphabet[crypto.randomInt(alphabet.length)];
  return out;
}

// Anything that leaves this module goes through here first. The key and the
// secret must never reach a log line or a response body, whatever the API
// happened to echo back.
export function redact(text, secrets = []) {
  let out = String(text ?? '');
  for (const secret of secrets) {
    const value = String(secret || '');
    if (value.length >= 4) out = out.split(value).join('***');
  }
  return out;
}

// Serialises signed calls so the 2-second limit holds even when two members
// verify at the same moment.
function schedule(task) {
  const next = queue.then(async () => {
    const since = Date.now() - lastCallAt;
    if (since < minInterval()) await wait(minInterval() - since);
    lastCallAt = Date.now();
    return task();
  });
  queue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function signedGet(method, params, key, secret, base) {
  // apiKey and time are part of what gets signed; apiSig itself is not.
  const full = { ...params, apiKey: key, time: String(params.time) };
  const apiSig = signRequest(method, full, secret);
  const qs = new URLSearchParams({ ...full, apiSig }).toString();
  const url = `${base}/${method}?${qs}`;
  const res = await fetch(url, {
    headers: { 'user-agent': 'icpc-damanhour-portal/8.0' },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, raw: text, dateHeader: res.headers.get('date') };
}

// Codeforces rejects a request whose `time` is more than five minutes away from
// its own clock. When that happens once, retry with the time taken from the
// server's Date header (minus a second, to stay on the safe side).
function timeFromDateHeader(dateHeader) {
  const ms = Date.parse(dateHeader || '');
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 1000) - 1;
}

// Verifies that (key, secret) belong to `handle`.
//
// Returns one of:
//   { status: 'verified' }        sources came back for this handle
//   { status: 'no_submissions' }  the account is real but empty, so there is
//                                 nothing to read sources from -> fall back
//   { status: 'mismatch' }        the API refused, or answered without sources
//   { status: 'error', message }  the request itself failed
export async function verifyOwnership({ handle, key, secret, base = DEFAULT_BASE(), now = () => Math.floor(Date.now() / 1000) }) {
  const secrets = [key, secret];
  const cleanHandle = String(handle || '').trim();
  if (!cleanHandle) return { status: 'error', message: 'No handle to verify.' };
  if (!key || !secret) return { status: 'error', message: 'The key and the secret are both required.' };

  const params = { handle: cleanHandle, from: '1', count: '10', includeSources: 'true', time: String(now()) };

  let attempt;
  try {
    attempt = await schedule(() => signedGet('user.status', params, key, secret, base));
  } catch (err) {
    return { status: 'error', message: redact(err.message || 'The request to Codeforces failed.', secrets) };
  }

  const json = attempt.json;
  const comment = redact(json?.comment || '', secrets);

  // Clock skew: try once more with the server's own idea of the time.
  if (json && json.status !== 'OK' && /time/i.test(comment) && /5 minutes|difference|too (big|large)/i.test(comment)) {
    const serverTime = timeFromDateHeader(attempt.dateHeader);
    if (serverTime) {
      try {
        const retry = await schedule(() =>
          signedGet('user.status', { ...params, time: String(serverTime) }, key, secret, base)
        );
        if (retry.json && retry.json.status === 'OK') {
          return judge(retry.json.result, cleanHandle);
        }
        return { status: 'mismatch', message: redact(retry.json?.comment || 'Codeforces refused the key.', secrets) };
      } catch (err) {
        return { status: 'error', message: redact(err.message || 'The request to Codeforces failed.', secrets) };
      }
    }
  }

  if (!json) {
    return { status: 'error', message: `Codeforces answered HTTP ${attempt.status}.` };
  }
  if (json.status !== 'OK') {
    // Wrong key, wrong secret, or a key that belongs to another account all
    // look like a FAILED answer here. None of them is proof of ownership.
    return { status: 'mismatch', message: comment || 'Codeforces refused the key.' };
  }

  return judge(json.result, cleanHandle);
}

function judge(result, handle) {
  const rows = Array.isArray(result) ? result : [];
  if (rows.length === 0) {
    // No submissions at all: the key may well be correct, but there is nothing
    // to prove it with. The caller offers the profile-code method instead.
    return { status: 'no_submissions' };
  }
  const wanted = String(handle).toLowerCase();
  const mine = rows.filter((row) => {
    const members = row?.author?.members || [];
    return members.some((m) => String(m?.handle || '').toLowerCase() === wanted);
  });
  if (mine.length === 0) return { status: 'mismatch' };
  const withSource = mine.some(
    (row) => typeof row.source === 'string' && row.source.length > 0
  );
  return withSource ? { status: 'verified' } : { status: 'mismatch' };
}
