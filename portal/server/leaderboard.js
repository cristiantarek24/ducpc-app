// Community leaderboard: members who registered with a Codeforces handle are
// ranked by their live Codeforces rating. Ratings are fetched from the public
// API and cached for 5 minutes. Members can opt out from the Profile page
// (includeInLeaderboard); opted-out members are not listed or counted.

import { listAllUsers } from './store.js';
import { getUsersInfo } from './codeforces.js';

const TTL_MS = 5 * 60 * 1000;
let cached = null;

export async function buildLeaderboard(force = false) {
  if (!force && cached && Date.now() - cached.at < TTL_MS) return cached.data;

  const members = (await listAllUsers()).filter((u) => u.prefs?.includeInLeaderboard !== false);
  const info = await getUsersInfo(members.map((m) => m.handle));

  const rows = [];
  for (const m of members) {
    const cf = info.get(String(m.handle).toLowerCase());
    if (!cf) continue; // handle no longer exists on Codeforces
    rows.push({
      userId: m.id,
      fullName: m.fullName,
      handle: cf.handle,
      rating: typeof cf.rating === 'number' ? cf.rating : null,
      maxRating: typeof cf.maxRating === 'number' ? cf.maxRating : null,
      cfRank: cf.rank || null,
      avatar: cf.avatar || null,
    });
  }

  // Rated members first, highest rating on top; unrated members go last.
  rows.sort((a, b) => {
    if (a.rating === null && b.rating === null) return a.handle.localeCompare(b.handle);
    if (a.rating === null) return 1;
    if (b.rating === null) return -1;
    return b.rating - a.rating || (b.maxRating ?? 0) - (a.maxRating ?? 0) || a.handle.localeCompare(b.handle);
  });

  // Standard competition ranking: equal ratings share a rank.
  let prev = null;
  let prevRank = 0;
  rows.forEach((r, i) => {
    if (r.rating === null) {
      r.rank = null;
      return;
    }
    r.rank = r.rating === prev ? prevRank : i + 1;
    prev = r.rating;
    prevRank = r.rank;
  });

  const data = {
    members: rows,
    total: rows.length,
    ratedCount: rows.filter((r) => r.rating !== null).length,
    generatedAt: new Date().toISOString(),
  };
  cached = { at: Date.now(), data };
  return data;
}

export function invalidateLeaderboard() {
  cached = null;
}
