import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  createUser,
  findByEmail,
  findById,
  checkPassword,
  issueToken,
  verifyToken,
  publicUser,
  updatePrefs,
  setAvatar,
  clearAvatar,
  getAvatar,
  findByHandle,
  startVerification,
  clearVerification,
  markHandleVerified,
} from './store.js';
import { getPool, describeDbError, describeTarget, isDbError } from './db.js';
import {
  getUserInfo,
  getSubmissions,
  getRatingHistory,
  getUpcomingContests,
} from './codeforces.js';
import {
  computeStats,
  computeUpsolving,
  computeActivity,
  computeTopicCoverage,
  buildAnalysisSummary,
  buildRecommendations,
} from './analysis.js';
import { computeRoadmap } from './roadmap.js';
import { buildLeaderboard, invalidateLeaderboard } from './leaderboard.js';
import { createRateLimiter } from './rate-limit.js';
import { newToken, inspectProfile, tokenExpired, TOKEN_TTL_MS } from './verify.js';
import { verifyOwnership } from './cfkey.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// The interface is bilingual, and a few answers are written on the server
// (the analysis summary, the recommendations, verdict words). Those take
// ?lang=ar and answer in Egyptian Arabic; anything else answers in English.
const langOf = (req) => (String(req.query.lang || '').toLowerCase().startsWith('ar') ? 'ar' : 'en');

// ---- rate limiting ------------------------------------------------------
// Every /api request is counted per client address. Sign-up and sign-in have
// their own tighter bucket, because each of those triggers Codeforces API calls
// and the auth routes are worth brute-forcing.
// Set RATE_LIMIT_ENABLED=false to switch it off; the numbers live in .env.
const RATE_LIMIT_ENABLED = !/^(0|false|off|no)$/i.test(
  String(process.env.RATE_LIMIT_ENABLED ?? 'true')
);

const apiLimiter = createRateLimiter({
  name: 'api',
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
  max: Number(process.env.RATE_LIMIT_MAX || 240),
});

const authLimiter = createRateLimiter({
  name: 'auth',
  windowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 600_000),
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 10),
  message: 'Too many sign-up or sign-in attempts. Wait a few minutes and try again.',
});

const verifyLimiter = createRateLimiter({
  name: 'verify',
  windowMs: Number(process.env.VERIFY_RATE_LIMIT_WINDOW_MS || 600_000),
  max: Number(process.env.VERIFY_RATE_LIMIT_MAX || 40),
  message: 'Too many handle checks. Wait a few minutes and try again.',
});

const limit = (limiter) => (req, res, next) =>
  RATE_LIMIT_ENABLED ? limiter(req, res, next) : next();

app.use('/api', limit(apiLimiter));

// ---- error helpers ------------------------------------------------------

// Database problems (server down, wrong password, schema not created) answer
// 503 with a message that says what to check, instead of a bare 500.
function dbError(res, err) {
  console.error('[db]', err.message);
  return res.status(503).json({ error: `Database: ${describeDbError(err)}` });
}

function cfError(res, err) {
  if (err.code === 'CF_NOT_FOUND') {
    return res.status(404).json({ error: err.message });
  }
  console.error('Codeforces error:', err.message);
  return res.status(502).json({ error: `Codeforces API: ${err.message}` });
}

// ---- auth helpers -------------------------------------------------------

async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not signed in' });
  try {
    const userId = await verifyToken(token);
    if (!userId) return res.status(401).json({ error: 'Not signed in' });
    const user = await findById(userId);
    if (!user) return res.status(401).json({ error: 'Account no longer exists' });
    req.user = publicUser(user);
    return next();
  } catch (err) {
    return dbError(res, err);
  }
}

// ---- health / database status ------------------------------------------

app.get('/api/health', async (_req, res) => {
  const target = describeTarget();
  try {
    const pool = await getPool();
    const info = await pool.query(
      `SELECT current_database() AS database, (SELECT count(*)::int FROM users) AS users`
    );
    res.json({
      ok: true,
      server: target.where,
      database: info.rows[0].database,
      users: info.rows[0].users,
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      server: target.where,
      database: target.database,
      error: describeDbError(err),
    });
  }
});

// ---- auth routes --------------------------------------------------------

app.post('/api/auth/register', limit(authLimiter), async (req, res) => {
  const { fullName, email, password, handle } = req.body || {};
  if (!fullName || !email || !password || !handle) {
    return res.status(400).json({ error: 'Full name, email, password and Codeforces handle are all required' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Passcode must be at least 8 characters' });
  }
  try {
    if (await findByEmail(email)) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    // One Codeforces handle belongs to one member: otherwise two people share a
    // rating on the leaderboard and neither entry means anything.
    const claimed = await findByHandle(handle);
    if (claimed) {
      return res.status(409).json({
        code: 'HANDLE_TAKEN',
        error: `The Codeforces handle "${claimed.handle}" is already registered on this portal. If it is yours, sign in to that account or talk to the community admin.`,
      });
    }
  } catch (err) {
    return dbError(res, err);
  }
  try {
    await getUserInfo(handle); // verify the handle exists on Codeforces
  } catch (err) {
    return cfError(res, err);
  }
  try {
    const user = await createUser({ fullName, email, password, handle });
    invalidateLeaderboard();
    return res.json({ token: await issueToken(user.id), user });
  } catch (err) {
    if (err.code === 'EMAIL_TAKEN') {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    if (err.code === 'HANDLE_TAKEN') {
      return res.status(409).json({ code: 'HANDLE_TAKEN', error: 'That Codeforces handle is already registered on this portal.' });
    }
    return dbError(res, err);
  }
});

app.post('/api/auth/login', limit(authLimiter), async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(401).json({ error: 'Wrong email or passcode' });
  }
  try {
    const user = await findByEmail(email);
    if (!user || !checkPassword(user, password)) {
      return res.status(401).json({ error: 'Wrong email or passcode' });
    }
    return res.json({ token: await issueToken(user.id), user: publicUser(user) });
  } catch (err) {
    return dbError(res, err);
  }
});

app.get('/api/me', auth, (req, res) => {
  res.json({ user: req.user });
});

app.put('/api/me/prefs', auth, async (req, res) => {
  try {
    const updated = await updatePrefs(req.user.id, req.body || {});
    invalidateLeaderboard();
    res.json({ user: updated });
  } catch (err) {
    dbError(res, err);
  }
});

// ---- handle ownership verification --------------------------------------
// The member puts a short code in their Codeforces first name, the server reads
// it back through the public API, and the handle counts as proven. Until then
// the account works normally but is marked unverified and stays unranked.

app.post('/api/verify/start', auth, limit(verifyLimiter), async (req, res) => {
  if (req.user.handleVerified) {
    return res.json({ alreadyVerified: true, user: req.user });
  }
  try {
    const token = newToken();
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);
    const user = await startVerification(req.user.id, token, expiresAt);
    if (!user) return res.status(404).json({ error: 'Account no longer exists' });
    return res.json({
      token,
      expiresAt: expiresAt.toISOString(),
      handle: user.handle,
      profileUrl: `https://codeforces.com/profile/${encodeURIComponent(user.handle)}`,
      user,
    });
  } catch (err) {
    return dbError(res, err);
  }
});

// Looks for the code on Codeforces right now (cache bypassed). Answers with the
// three states the interface shows: verified, not found yet, or nothing pending.
app.post('/api/verify/check', auth, limit(verifyLimiter), async (req, res) => {
  try {
    const me = await findById(req.user.id);
    if (!me) return res.status(401).json({ error: 'Account no longer exists' });
    if (me.handleVerified) return res.json({ verified: true, user: publicUser(me) });
    if (!me.verifyToken) {
      return res.status(409).json({
        code: 'NO_TOKEN',
        error: 'No code is waiting. Start the check to get one.',
      });
    }
    if (tokenExpired(me.verifyTokenExpires)) {
      const cleared = await clearVerification(me.id);
      return res.status(409).json({
        code: 'TOKEN_EXPIRED',
        error: 'That code expired. Start again to get a fresh one.',
        user: cleared,
      });
    }

    let info;
    try {
      info = await getUserInfo(me.handle, { fresh: true });
    } catch (err) {
      return cfError(res, err);
    }
    const seen = inspectProfile(info, me.verifyToken);
    if (!seen.matched) {
      return res.json({
        verified: false,
        code: 'NOT_FOUND_YET',
        token: me.verifyToken,
        firstName: seen.firstName,
        lastName: seen.lastName,
        organization: seen.organization,
        checkedAt: new Date().toISOString(),
      });
    }
    const user = await markHandleVerified(me.id, 'profile_token');
    invalidateLeaderboard();
    return res.json({ verified: true, user });
  } catch (err) {
    return dbError(res, err);
  }
});

// "I am not doing this now": forget the code, stay unverified, try again later.
app.post('/api/verify/cancel', auth, async (req, res) => {
  try {
    const user = await clearVerification(req.user.id);
    return res.json({ cancelled: true, user });
  } catch (err) {
    return dbError(res, err);
  }
});

// ---- handle ownership by API key (v8, the primary method) ----------------
// The member creates a key on codeforces.com/settings/api and pastes the pair
// once. One signed user.status call with includeSources=true is the proof: the
// API only returns sources for the account that owns the key. The key and the
// secret are used for that call and then dropped. Nothing about them is stored,
// logged, or sent back to the browser.

app.post('/api/verify/api-key', auth, limit(verifyLimiter), async (req, res) => {
  if (req.user.handleVerified) {
    return res.json({ verified: true, method: req.user.verifyMethod || 'api_key', user: req.user });
  }
  const key = String(req.body?.key || '').trim();
  const secret = String(req.body?.secret || '').trim();
  if (!key || !secret) {
    return res.status(400).json({
      code: 'KEY_REQUIRED',
      error: 'Both the API key and the API secret are needed.',
    });
  }
  if (key.length > 64 || secret.length > 64) {
    return res.status(400).json({ code: 'KEY_INVALID', error: 'That does not look like a Codeforces API key.' });
  }

  let result;
  try {
    result = await verifyOwnership({ handle: req.user.handle, key, secret });
  } catch (err) {
    // Even the unexpected path must not carry the pair into a log line.
    console.error('[verify] api-key check failed:', err.message);
    return res.status(502).json({ code: 'CF_ERROR', error: 'The request to Codeforces failed. Try again in a minute.' });
  }

  if (result.status === 'verified') {
    const user = await markHandleVerified(req.user.id, 'api_key');
    invalidateLeaderboard();
    return res.json({ verified: true, method: 'api_key', user });
  }
  if (result.status === 'no_submissions') {
    return res.status(409).json({
      code: 'NO_SUBMISSIONS',
      error:
        'Your Codeforces account has no submissions yet, so there is nothing to prove the key with. Use the profile code method below instead.',
    });
  }
  if (result.status === 'mismatch') {
    return res.status(400).json({
      code: 'KEY_MISMATCH',
      error:
        result.message ||
        'Codeforces did not confirm this key belongs to your handle. Check that the key was created on this account.',
    });
  }
  return res.status(502).json({ code: 'CF_ERROR', error: result.message || 'The request to Codeforces failed.' });
});

// ---- community leaderboard ----------------------------------------------

app.get('/api/leaderboard', auth, async (req, res) => {
  try {
    const lb = await buildLeaderboard();
    const me = lb.members.find((m) => m.userId === req.user.id) || null;
    const members = lb.members.map(({ userId, ...rest }) => ({
      ...rest,
      avatarUrl: rest.hasAvatar ? `/avatar/${userId}?v=${rest.avatarVersion || 0}` : null,
      isMe: userId === req.user.id,
    }));
    res.json({
      members,
      total: lb.total,
      ratedCount: lb.ratedCount,
      generatedAt: lb.generatedAt,
      verifiedCount: lb.verifiedCount,
      unverifiedCount: lb.unverifiedCount,
      memberCount: lb.memberCount,
      me: me
        ? { rank: me.rank, rating: me.rating, handle: me.handle, verified: me.verified }
        : null,
      optedOut: req.user.prefs?.includeInLeaderboard === false,
    });
  } catch (err) {
    if (isDbError(err)) return dbError(res, err);
    cfError(res, err);
  }
});

app.get('/api/leaderboard/me', auth, async (req, res) => {
  try {
    const lb = await buildLeaderboard();
    const me = lb.members.find((m) => m.userId === req.user.id) || null;
    res.json({
      rank: me ? me.rank : null,
      rating: me ? me.rating : null,
      verified: me ? me.verified : false,
      total: lb.total,
      ratedCount: lb.ratedCount,
      optedOut: req.user.prefs?.includeInLeaderboard === false,
      top: lb.members.slice(0, 3).map(({ userId, ...rest }) => rest),
    });
  } catch (err) {
    if (isDbError(err)) return dbError(res, err);
    cfError(res, err);
  }
});

// ---- Codeforces proxy routes -------------------------------------------

// Lightweight handle check for the sign-up form's "CF Verified" state.
app.get('/api/cf/check-handle', async (req, res) => {
  const handle = String(req.query.handle || '').trim();
  if (!handle) return res.status(400).json({ error: 'handle is required' });
  try {
    const info = await getUserInfo(handle);
    res.json({ ok: true, handle: info.handle, rating: info.rating ?? null, rank: info.rank ?? null, avatar: info.avatar });
  } catch (err) {
    if (err.code === 'CF_NOT_FOUND') return res.json({ ok: false, error: 'Handle not found on Codeforces' });
    cfError(res, err);
  }
});

app.get('/api/cf/profile/:handle', async (req, res) => {
  try {
    const [info, submissions, ratingHistory] = await Promise.all([
      getUserInfo(req.params.handle),
      getSubmissions(req.params.handle),
      getRatingHistory(req.params.handle).catch(() => []),
    ]);
    const stats = computeStats(submissions);
    const lastContest = ratingHistory.length ? ratingHistory[ratingHistory.length - 1] : null;
    res.json({
      info,
      stats: { ...stats, solvedKeys: undefined },
      solvedCount: stats.solved,
      firstTryAcRate: stats.firstTryAcRate,
      lastContest: lastContest
        ? {
            contestName: lastContest.contestName,
            rank: lastContest.rank,
            oldRating: lastContest.oldRating,
            newRating: lastContest.newRating,
            change: lastContest.newRating - lastContest.oldRating,
          }
        : null,
      contestsCount: ratingHistory.length,
    });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/cf/analysis/:handle', async (req, res) => {
  try {
    const submissions = await getSubmissions(req.params.handle);
    const lang = langOf(req);
    const stats = computeStats(submissions);
    res.json({
      lang,
      summary: buildAnalysisSummary(stats, req.params.handle, lang),
      stats: { ...stats, solvedKeys: undefined },
      recommendations: buildRecommendations(stats, lang),
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/cf/upsolving/:handle', async (req, res) => {
  try {
    const submissions = await getSubmissions(req.params.handle);
    const queue = computeUpsolving(submissions, langOf(req));
    const stats = computeStats(submissions);
    res.json({
      queue,
      submissionsAnalyzed: submissions.length,
      total: queue.length,
      pending: queue.filter((q) => q.status === 'PENDING').length,
      inProgress: queue.filter((q) => q.status === 'IN_PROGRESS').length,
      upsolveRate:
        stats.attempted > 0 ? Math.round((stats.solved / stats.attempted) * 100) : 0,
    });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/cf/activity/:handle', async (req, res) => {
  try {
    const submissions = await getSubmissions(req.params.handle, 200);
    res.json({ activity: computeActivity(submissions, 8, langOf(req)) });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/cf/topic-coverage/:handle', async (req, res) => {
  try {
    const submissions = await getSubmissions(req.params.handle);
    res.json({ coverage: computeTopicCoverage(submissions) });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/cf/upcoming', async (_req, res) => {
  try {
    res.json({ contests: await getUpcomingContests() });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/roadmap/:handle', async (req, res) => {
  try {
    const submissions = await getSubmissions(req.params.handle);
    const stats = computeStats(submissions);
    res.json(computeRoadmap(stats.solvedKeys));
  } catch (err) {
    cfError(res, err);
  }
});

// ---- profile picture -----------------------------------------------------
// The image is stored in Postgres (users.avatar_bytes) so it survives a restart
// and a redeploy, and there is no upload directory to configure or to lose. The
// route below is deliberately outside /api and outside the JSON body parser: it
// takes the raw image bytes and answers with the refreshed user.

const AVATAR_MAX_BYTES = Number(process.env.AVATAR_MAX_BYTES || 2 * 1024 * 1024);
const avatarBody = express.raw({
  type: ['image/png', 'image/jpeg', 'image/webp'],
  limit: AVATAR_MAX_BYTES,
});

// What the bytes actually are, decided by the bytes and not by the header the
// browser sent: a .txt renamed to .png is refused here.
function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) {
    return 'image/png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

app.put('/api/me/avatar', auth, limit(apiLimiter), avatarBody, async (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : null;
  if (!body || body.length === 0) {
    return res.status(415).json({
      code: 'AVATAR_TYPE',
      error: 'Send the picture itself as image/png, image/jpeg or image/webp.',
    });
  }
  if (body.length > AVATAR_MAX_BYTES) {
    return res.status(413).json({
      code: 'AVATAR_TOO_BIG',
      error: `The picture is larger than ${Math.round(AVATAR_MAX_BYTES / (1024 * 1024))} MB.`,
    });
  }
  const mime = sniffImage(body);
  if (!mime) {
    return res.status(415).json({
      code: 'AVATAR_TYPE',
      error: 'That file is not a PNG, JPEG or WebP image.',
    });
  }
  try {
    const user = await setAvatar(req.user.id, mime, body);
    invalidateLeaderboard();
    return res.json({ user });
  } catch (err) {
    return dbError(res, err);
  }
});

app.delete('/api/me/avatar', auth, async (req, res) => {
  try {
    const user = await clearAvatar(req.user.id);
    invalidateLeaderboard();
    return res.json({ user });
  } catch (err) {
    return dbError(res, err);
  }
});

// Public on purpose: an <img> tag cannot send an Authorization header. The URL
// only contains the member id, which is already visible on the leaderboard.
// A member with no picture gets a 404 and the interface draws their initials.
app.get('/avatar/:id', async (req, res) => {
  try {
    const avatar = await getAvatar(req.params.id);
    if (!avatar) return res.status(404).json({ error: 'No picture for this member' });
    res.setHeader('Content-Type', avatar.mime);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(avatar.bytes);
  } catch (err) {
    return res.status(404).json({ error: 'No picture for this member' });
  }
});

// Unknown /api paths answer JSON 404, never the HTML shell (removed routes such
// as the old /api/team land here).
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// ---- static client (production build) ----------------------------------

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Last resort: answer with JSON, never with an HTML stack trace.
app.use((err, _req, res, _next) => {
  if (res.headersSent) return;
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({
      code: 'TOO_BIG',
      error: `That file is larger than ${Math.round(AVATAR_MAX_BYTES / (1024 * 1024))} MB.`,
    });
  }
  console.error('[error]', err);
  if (isDbError(err)) return dbError(res, err);
  return res.status(500).json({ error: 'Something went wrong on the server. Check the terminal running npm start.' });
});

process.on('unhandledRejection', (err) => {
  console.error('[unhandled]', isDbError(err) ? describeDbError(err) : err);
});

app.listen(PORT, () => {
  const target = describeTarget();
  console.log(`ICPC Damanhour server listening on http://localhost:${PORT}`);
  console.log(`Database target: ${target.where} / ${target.database} (login ${target.user})`);
  getPool()
    .then(() => console.log('PostgreSQL connection OK.'))
    .catch((err) => {
      console.error('PostgreSQL connection FAILED:', describeDbError(err));
      console.error('The server is still running: open the app and check GET /api/health, or fix .env and restart.');
    });
});
