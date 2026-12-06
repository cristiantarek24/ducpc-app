// Community leaderboard: members are ranked by their live Codeforces rating.
// Ratings are fetched from the public API and cached for 5 minutes. Members can
// opt out from the Profile page (includeInLeaderboard); opted-out members are
// not listed or counted.
//
// v7: only members who have proven the handle is theirs (handle_verified) are
// ranked. Everyone else is still listed, under "not verified yet", with no rank
// and no effect on anybody else's position. That is what makes a place on the
// board mean something: the rating behind it belongs to the person who claimed
// it.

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
      verified: Boolean(m.handleVerified),
      hasAvatar: Boolean(m.hasAvatar),
      avatarVersion: m.avatarUpdatedAt ? Date.parse(m.avatarUpdatedAt) : null,
    });
  }

  // Verified members first, rated before unrated, highest rating on top.
  rows.sort((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (a.rating === null && b.rating === null) return a.handle.localeCompare(b.handle);
    if (a.rating === null) return 1;
    if (b.rating === null) return -1;
    return b.rating - a.rating || (b.maxRating ?? 0) - (a.maxRating ?? 0) || a.handle.localeCompare(b.handle);
  });

  // Standard competition ranking over the verified members only: equal ratings
  // share a rank, and an unverified row never takes a number away from anyone.
  let prev = null;
  let prevRank = 0;
  let place = 0;
  rows.forEach((r) => {
    if (!r.verified || r.rating === null) {
      r.rank = null;
      return;
    }
    place += 1;
    r.rank = r.rating === prev ? prevRank : place;
    prev = r.rating;
    prevRank = r.rank;
  });

  const verifiedRows = rows.filter((r) => r.verified);
  const data = {
    members: rows,
    total: verifiedRows.length, // the ranked pool
    ratedCount: verifiedRows.filter((r) => r.rating !== null).length,
    verifiedCount: verifiedRows.length,
    unverifiedCount: rows.length - verifiedRows.length,
    memberCount: rows.length,
    generatedAt: new Date().toISOString(),
  };
  cached = { at: Date.now(), data };
  return data;
}

export function invalidateLeaderboard() {
  cached = null;
}
