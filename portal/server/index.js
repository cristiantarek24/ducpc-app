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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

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

app.post('/api/auth/register', async (req, res) => {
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
    return dbError(res, err);
  }
});

app.post('/api/auth/login', async (req, res) => {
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

// ---- community leaderboard ----------------------------------------------

app.get('/api/leaderboard', auth, async (req, res) => {
  try {
    const lb = await buildLeaderboard();
    const me = lb.members.find((m) => m.userId === req.user.id) || null;
    const members = lb.members.map(({ userId, ...rest }) => ({ ...rest, isMe: userId === req.user.id }));
    res.json({
      members,
      total: lb.total,
      ratedCount: lb.ratedCount,
      generatedAt: lb.generatedAt,
      me: me
        ? { rank: me.rank, rating: me.rating, handle: me.handle }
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
    const stats = computeStats(submissions);
    res.json({
      summary: buildAnalysisSummary(stats, req.params.handle),
      stats: { ...stats, solvedKeys: undefined },
      recommendations: buildRecommendations(stats),
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    cfError(res, err);
  }
});

app.get('/api/cf/upsolving/:handle', async (req, res) => {
  try {
    const submissions = await getSubmissions(req.params.handle);
    const queue = computeUpsolving(submissions);
    const stats = computeStats(submissions);
    res.json({
      queue,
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
    res.json({ activity: computeActivity(submissions, 8) });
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

// ---- static client (production build) ----------------------------------

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Last resort: answer with JSON, never with an HTML stack trace.
app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  if (res.headersSent) return;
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
