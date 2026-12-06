// A tiny stand-in for the public Codeforces API, used to test the handle
// ownership check end to end.
//
// Why it exists: the check works by reading the member's Codeforces profile
// back and looking for a code there. Nobody can edit someone else's real
// Codeforces profile from a test, so the only honest way to walk the flow
// (code shown -> not found yet -> found -> verified) is to point the server at
// this stub with CF_API_BASE and play the part of Codeforces.
//
//   node server/test/cf-stub.mjs          # listens on 4100
//   CF_API_BASE=http://127.0.0.1:4100/api PORT=4001 node server/index.js
//
// Then:
//   curl -X POST localhost:4100/_control/first-name -d '{"handle":"Errichto","firstName":"Ahmed ICPC-XXXXXX"}'
//
// It is never used in normal operation: without CF_API_BASE the server talks to
// codeforces.com.

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.CF_STUB_PORT || 4100);

// What the fake members' profiles hold. The verification check reads firstName
// and organization, so those are the two fields the control endpoint changes.
const profiles = new Map();

// API keys the stub knows: key -> { secret, handle }. Create one with
//   curl -X POST localhost:4100/_control/key -d '{"key":"K","secret":"S","handle":"Mina"}'
// The stub checks the apiSig exactly as the Codeforces docs describe and, like
// the documented rule for includeSources, only returns source code when the key
// belongs to the handle that is asked about. How the real service answers for a
// handle that is NOT the key owner (FAILED vs sources silently omitted) is not
// known from the docs, so STUB_FOREIGN=omit switches the stub to the second
// behaviour; the default is FAILED. The portal treats both as not verified.
const keys = new Map();

function checkSignature(url, method) {
  const q = url.searchParams;
  const key = q.get('apiKey');
  const sig = q.get('apiSig') || '';
  const known = keys.get(key);
  if (!known) return { ok: false, comment: 'apiKey: Invalid apiKey' };
  const rand = sig.slice(0, 6);
  const params = [...q.entries()].filter(([k]) => k !== 'apiSig');
  params.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  const body = params.map(([k, v]) => `${k}=${v}`).join('&');
  const want = rand + crypto.createHash('sha512').update(`${rand}/${method}?${body}#${known.secret}`).digest('hex');
  if (want !== sig) return { ok: false, comment: 'apiSig: Incorrect signature' };
  return { ok: true, owner: known.handle };
}

function profileFor(handle) {
  const key = String(handle || '').toLowerCase();
  if (!profiles.has(key)) {
    profiles.set(key, {
      handle,
      firstName: 'Ahmed',
      lastName: 'Somael',
      organization: 'Damanhour University',
      rating: 1487,
      maxRating: 1523,
      rank: 'specialist',
      maxRank: 'specialist',
      avatar: '',
      country: 'Egypt',
    });
  }
  return profiles.get(key);
}

const PROBLEMS = [
  { contestId: 4, index: 'A', name: 'Watermelon', rating: 800, tags: ['brute force', 'math'] },
  { contestId: 71, index: 'A', name: 'Way Too Long Words', rating: 800, tags: ['strings'] },
  { contestId: 231, index: 'A', name: 'Team', rating: 800, tags: ['brute force', 'greedy', 'implementation'] },
  { contestId: 158, index: 'A', name: 'Next Round', rating: 800, tags: ['implementation'] },
  { contestId: 282, index: 'A', name: 'Bit++', rating: 800, tags: ['implementation'] },
  { contestId: 112, index: 'A', name: 'Petya and Strings', rating: 800, tags: ['implementation', 'strings'] },
  { contestId: 339, index: 'A', name: 'Helpful Maths', rating: 800, tags: ['greedy', 'implementation', 'sortings'] },
  { contestId: 706, index: 'B', name: 'Interesting drink', rating: 1100, tags: ['binary search', 'implementation'] },
  { contestId: 279, index: 'B', name: 'Books', rating: 1400, tags: ['binary search', 'brute force', 'two pointers'] },
  { contestId: 492, index: 'B', name: 'Vanya and Lanterns', rating: 1200, tags: ['binary search', 'implementation', 'math'] },
  { contestId: 474, index: 'B', name: 'Worms', rating: 1200, tags: ['binary search', 'implementation'] },
  { contestId: 337, index: 'A', name: 'Puzzles', rating: 900, tags: ['greedy', 'implementation', 'sortings'] },
  { contestId: 26, index: 'A', name: 'Almost Prime', rating: 900, tags: ['number theory'] },
  { contestId: 230, index: 'B', name: 'T-primes', rating: 1300, tags: ['binary search', 'math', 'number theory'] },
  { contestId: 550, index: 'C', name: 'Divisibility by Eight', rating: 1500, tags: ['brute force', 'dp', 'math'] },
  { contestId: 580, index: 'C', name: 'Kefa and Park', rating: 1500, tags: ['dfs and similar', 'graphs', 'trees'] },
  { contestId: 489, index: 'B', name: 'Berland National Library', rating: 1400, tags: ['binary search', 'data structures'] },
  { contestId: 466, index: 'C', name: 'Number of Ways', rating: 1700, tags: ['binary search', 'data structures', 'dp'] },
];

// A plausible submission history: mostly accepted early problems, a few failed
// attempts that belong in the upsolving queue.
function submissionsFor(handle) {
  const out = [];
  let id = 100000;
  let t = 1796000000;
  PROBLEMS.forEach((problem, i) => {
    const attempts = i % 5 === 0 ? 2 : 1;
    for (let a = 0; a < attempts; a += 1) {
      const last = a === attempts - 1;
      const ok = i % 5 !== 0 || last;
      out.push({
        id: (id += 1),
        contestId: problem.contestId,
        creationTimeSeconds: (t += 900),
        relativeTimeSeconds: 0,
        problem,
        author: { members: [{ handle }] },
        programmingLanguage: 'GNU C++17',
        verdict: ok ? 'OK' : i % 2 === 0 ? 'WRONG_ANSWER' : 'TIME_LIMIT_EXCEEDED',
        testset: 'TESTS',
        passedTestCount: ok ? 40 : 3,
        timeConsumedMillis: 46 + (i % 7) * 10,
        memoryConsumedBytes: 1024 * (256 + i),
      });
    }
  });
  return out.reverse();
}

function send(res, body, status = 200) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(payload);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const q = url.searchParams;

  if (url.pathname === '/_control/first-name' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        const { handle, firstName, organization } = JSON.parse(body || '{}');
        const p = profileFor(handle);
        if (typeof firstName === 'string') p.firstName = firstName;
        if (typeof organization === 'string') p.organization = organization;
        send(res, { ok: true, profile: p });
      } catch (err) {
        send(res, { ok: false, error: err.message }, 400);
      }
    });
    return;
  }

  if (url.pathname === '/api/user.info') {
    const handles = String(q.get('handles') || '').split(';').filter(Boolean);
    if (handles.length === 0) return send(res, { status: 'FAILED', comment: 'handles: empty' });
    const result = handles.map((h) => profileFor(h));
    return send(res, { status: 'OK', result });
  }

  if (url.pathname === '/_control/key' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const { key, secret, handle } = JSON.parse(body || '{}');
      keys.set(key, { secret, handle });
      send(res, { ok: true });
    });
    return;
  }

  if (url.pathname === '/api/user.status') {
    const handle = String(q.get('handle') || '');
    const count = Number(q.get('count') || 2000);
    let subs = submissionsFor(handle).slice(0, count);
    if (q.get('apiKey')) {
      const sig = checkSignature(url, 'user.status');
      if (!sig.ok) return send(res, { status: 'FAILED', comment: sig.comment });
      const mine = String(sig.owner).toLowerCase() === handle.toLowerCase();
      if (q.get('includeSources') === 'true') {
        if (mine) subs = subs.map((x) => ({ ...x, source: '#include <bits/stdc++.h>\nint main(){}' }));
        else if (process.env.STUB_FOREIGN !== 'omit') {
          return send(res, { status: 'FAILED', comment: 'includeSources: Source codes are available only for your own account' });
        }
      }
    }
    if (handle === 'EmptyAccount') subs = [];
    return send(res, { status: 'OK', result: subs });
  }

  if (url.pathname === '/api/user.rating') {
    return send(res, {
      status: 'OK',
      result: [
        { contestId: 1900, contestName: 'Codeforces Round 900 (Div. 3)', handle: q.get('handle'), rank: 812, ratingUpdateTimeSeconds: 1795000000, oldRating: 1402, newRating: 1487 },
      ],
    });
  }

  if (url.pathname === '/api/contest.list') {
    const now = Math.floor(Date.now() / 1000);
    return send(res, {
      status: 'OK',
      result: [
        { id: 2001, name: 'Codeforces Round 999 (Div. 2)', phase: 'BEFORE', startTimeSeconds: now + 86400, durationSeconds: 7200, type: 'CF' },
        { id: 2002, name: 'Educational Codeforces Round 180', phase: 'BEFORE', startTimeSeconds: now + 3 * 86400, durationSeconds: 7200, type: 'ICPC' },
      ],
    });
  }

  return send(res, { status: 'FAILED', comment: `stub has no route ${url.pathname}` }, 404);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Codeforces API stub on http://127.0.0.1:${PORT}/api`);
});
