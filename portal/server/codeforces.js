// Thin client for the public Codeforces API (https://codeforces.com/apiHelp).
// The public API needs no key for the read methods we use. Responses are
// cached briefly in memory so we stay well inside the API's rate limits.

const BASE = 'https://codeforces.com/api';
const cache = new Map();
const CACHE_TTL_MS = 60 * 1000; // 60s

async function cf(method, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const url = `${BASE}/${method}${qs ? `?${qs}` : ''}`;
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const res = await fetch(url, { headers: { 'user-agent': 'icpc-damanhour-portal/1.0' } });
  const json = await res.json().catch(() => null);
  if (!json) {
    throw new Error(`Codeforces API HTTP ${res.status}`);
  }
  if (json.status !== 'OK') {
    const comment = json.comment || 'Codeforces API error';
    const err = new Error(comment);
    err.code = /not found|does not exist/i.test(comment) ? 'CF_NOT_FOUND' : 'CF_FAILED';
    throw err;
  }
  cache.set(url, { at: Date.now(), data: json.result });
  return json.result;
}

export async function getUserInfo(handle) {
  const users = await cf('user.info', { handles: handle });
  if (!users || users.length === 0) {
    const err = new Error(`handle "${handle}" not found on Codeforces`);
    err.code = 'CF_NOT_FOUND';
    throw err;
  }
  return users[0];
}

export async function getSubmissions(handle, count = 2000) {
  return cf('user.status', { handle, from: 1, count });
}

export async function getRatingHistory(handle) {
  return cf('user.rating', { handle });
}

export async function getUpcomingContests() {
  const contests = await cf('contest.list', {});
  return contests
    .filter((c) => c.phase === 'BEFORE')
    .sort((a, b) => (a.startTimeSeconds || 0) - (b.startTimeSeconds || 0))
    .slice(0, 4)
    .map((c) => ({
      id: c.id,
      name: c.name,
      startTimeSeconds: c.startTimeSeconds,
      durationSeconds: c.durationSeconds,
      type: c.type,
      url: `https://codeforces.com/contest/${c.id}`,
    }));
}

// Batch lookup for the community leaderboard. Codeforces accepts up to 10000
// handles per call, but one unknown handle fails the whole call, so on error
// we fall back to per-handle lookups and skip the ones that no longer exist.
export async function getUsersInfo(handles) {
  const out = new Map();
  const unique = [...new Set(handles.map((h) => String(h).trim()).filter(Boolean))];
  for (let i = 0; i < unique.length; i += 200) {
    const chunk = unique.slice(i, i + 200);
    try {
      const users = await cf('user.info', { handles: chunk.join(';') });
      for (const u of users) out.set(u.handle.toLowerCase(), u);
    } catch (err) {
      if (err.code !== 'CF_NOT_FOUND') throw err;
      for (const h of chunk) {
        try {
          const u = await getUserInfo(h);
          out.set(u.handle.toLowerCase(), u);
        } catch (e) {
          if (e.code !== 'CF_NOT_FOUND') throw e;
        }
      }
    }
  }
  return out;
}
