// User store backed by PostgreSQL.
// This replaces the old server/data/users.json file store: same functions, same
// return shapes, but every call is async because it goes to the database.
// Passwords are still hashed with scrypt (salt + pass_hash columns on users).

import crypto from 'node:crypto';
import { getPool } from './db.js';

const USER_COLUMNS = `id, full_name, email, handle, salt, pass_hash, created_at,
  contest_reminders, include_in_leaderboard, email_editorials,
  handle_verified, handle_verify_method, handle_verified_at,
  handle_token, handle_token_expires, avatar_updated_at,
  (avatar_bytes IS NOT NULL) AS has_avatar`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

// Database row -> the shape the rest of the server works with.
function toUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    handle: row.handle,
    salt: String(row.salt).trim(),
    passHash: String(row.pass_hash).trim(),
    createdAt: new Date(row.created_at).toISOString(),
    handleVerified: Boolean(row.handle_verified),
    verifyMethod: row.handle_verify_method || null,
    verifiedAt: row.handle_verified_at ? new Date(row.handle_verified_at).toISOString() : null,
    // The image itself is fetched separately; the flag is enough for the pages
    // and it keeps every ordinary query from dragging a few hundred kilobytes.
    hasAvatar: Boolean(row.has_avatar),
    avatarUpdatedAt: row.has_avatar && row.avatar_updated_at ? new Date(row.avatar_updated_at).toISOString() : null,
    // A pending verification token belongs to its owner and nobody else, so it
    // travels with the private user object and out through publicUser below.
    verifyToken: row.handle_token || null,
    verifyTokenExpires: row.handle_token_expires
      ? new Date(row.handle_token_expires).toISOString()
      : null,
    prefs: {
      contestReminders: Boolean(row.contest_reminders),
      includeInLeaderboard: Boolean(row.include_in_leaderboard),
      emailEditorials: Boolean(row.email_editorials),
    },
  };
}

// What the browser is allowed to see: no salt, no hash.
export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    handle: user.handle,
    createdAt: user.createdAt,
    handleVerified: Boolean(user.handleVerified),
    verifyMethod: user.verifyMethod || null,
    verifiedAt: user.verifiedAt || null,
    hasAvatar: Boolean(user.hasAvatar),
    avatarUpdatedAt: user.avatarUpdatedAt || null,
    verifyToken: user.verifyToken || null,
    verifyTokenExpires: user.verifyTokenExpires || null,
    prefs: user.prefs,
  };
}

export async function findByEmail(email) {
  const pool = await getPool();
  const { rows } = await pool.query(
    `SELECT ${USER_COLUMNS} FROM users WHERE lower(email) = lower($1) LIMIT 1`,
    [String(email)]
  );
  return toUser(rows[0]);
}

export async function findById(id) {
  if (!UUID_RE.test(String(id))) return null; // a tampered token, not a real id
  const pool = await getPool();
  const { rows } = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1 LIMIT 1`, [
    String(id),
  ]);
  return toUser(rows[0]);
}

export async function createUser({ fullName, email, password, handle }) {
  const pool = await getPool();
  const salt = crypto.randomBytes(16).toString('hex');
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (id, full_name, email, handle, salt, pass_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${USER_COLUMNS}`,
      [crypto.randomUUID(), fullName, email, handle, salt, hashPassword(password, salt)]
    );
    return publicUser(toUser(rows[0]));
  } catch (err) {
    // 23505 = unique_violation. Which index fired decides what the member is
    // told: the same email twice, or a Codeforces handle that is already taken.
    if (err.code === '23505') {
      if (/handle/i.test(err.constraint || '')) {
        const dup = new Error('That Codeforces handle is already registered');
        dup.code = 'HANDLE_TAKEN';
        throw dup;
      }
      const dup = new Error('An account with this email already exists');
      dup.code = 'EMAIL_TAKEN';
      throw dup;
    }
    throw err;
  }
}

// Lookup by Codeforces handle, case-insensitive: a handle can only belong to one
// account.
export async function findByHandle(handle) {
  const pool = await getPool();
  const { rows } = await pool.query(
    `SELECT ${USER_COLUMNS} FROM users WHERE lower(handle) = lower($1) LIMIT 1`,
    [String(handle || '')]
  );
  return toUser(rows[0]);
}

// Compares the submitted passcode with the stored scrypt hash.
export function checkPassword(user, password) {
  if (!user || !user.passHash || !user.salt) return false;
  const expected = Buffer.from(user.passHash, 'hex');
  const actual = Buffer.from(hashPassword(password, user.salt), 'hex');
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

// Partial update: only the preference keys present in the body change, the rest
// keep their current value (COALESCE against the column itself).
export async function updatePrefs(userId, prefs = {}) {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const bit = (value) => (typeof value === 'boolean' ? value : null);
  const { rows } = await pool.query(
    `UPDATE users SET
       contest_reminders = COALESCE($2::boolean, contest_reminders),
       include_in_leaderboard = COALESCE($3::boolean, include_in_leaderboard),
       email_editorials = COALESCE($4::boolean, email_editorials)
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [
      String(userId),
      bit(prefs.contestReminders),
      bit(prefs.includeInLeaderboard),
      bit(prefs.emailEditorials),
    ]
  );
  return publicUser(toUser(rows[0]));
}

// ---- handle ownership verification --------------------------------------

// Stores the token the member has to put in their Codeforces profile, and when
// it stops being accepted. Starting again simply replaces the old token.
export async function startVerification(userId, token, expiresAt) {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const { rows } = await pool.query(
    `UPDATE users SET handle_token = $2, handle_token_expires = $3
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [String(userId), String(token), expiresAt]
  );
  return publicUser(toUser(rows[0]));
}

// The member gave up, or the token expired: forget it, stay unverified.
export async function clearVerification(userId) {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const { rows } = await pool.query(
    `UPDATE users SET handle_token = NULL, handle_token_expires = NULL
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [String(userId)]
  );
  return publicUser(toUser(rows[0]));
}

// The handle is now proven to be theirs. `method` records which check proved it
// ('api_key' or 'profile_token'); the API key and secret are not part of this and
// are never written anywhere.
export async function markHandleVerified(userId, method = 'profile_token') {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const { rows } = await pool.query(
    `UPDATE users
     SET handle_verified = true,
         handle_verify_method = $2,
         handle_verified_at = now(),
         handle_token = NULL,
         handle_token_expires = NULL
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [String(userId), String(method)]
  );
  return publicUser(toUser(rows[0]));
}

// ---- profile picture ------------------------------------------------------
// The image lives in the database (avatar_bytes) so it survives a restart and a
// redeploy without a writable upload directory. The server validates the bytes
// before calling setAvatar; this file only stores what it is handed.

export async function setAvatar(userId, mime, bytes) {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const { rows } = await pool.query(
    `UPDATE users SET avatar_mime = $2, avatar_bytes = $3, avatar_updated_at = now()
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [String(userId), String(mime), bytes]
  );
  return publicUser(toUser(rows[0]));
}

export async function clearAvatar(userId) {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const { rows } = await pool.query(
    `UPDATE users SET avatar_mime = NULL, avatar_bytes = NULL, avatar_updated_at = now()
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [String(userId)]
  );
  return publicUser(toUser(rows[0]));
}

// Returns { mime, bytes } or null. A member who never uploaded anything, or who
// removed their photo, has no row to find here and the client draws initials.
export async function getAvatar(userId) {
  if (!UUID_RE.test(String(userId))) return null;
  const pool = await getPool();
  const { rows } = await pool.query(
    'SELECT avatar_mime, avatar_bytes FROM users WHERE id = $1 AND avatar_bytes IS NOT NULL',
    [String(userId)]
  );
  if (!rows[0]) return null;
  return { mime: rows[0].avatar_mime || 'application/octet-stream', bytes: rows[0].avatar_bytes };
}

export async function listAllUsers() {
  const pool = await getPool();
  const { rows } = await pool.query(`SELECT ${USER_COLUMNS} FROM users ORDER BY created_at ASC`);
  return rows.map((row) => publicUser(toUser(row)));
}

// ---- sessions ------------------------------------------------------------
// Tokens stay stateless (HMAC, 30 days). The signing secret is created once and
// kept in the settings table, so it survives restarts and every machine that
// shares the database uses the same one.

let secretCache = null;

async function getSecret() {
  if (secretCache) return secretCache;
  const pool = await getPool();
  const created = crypto.randomBytes(32).toString('hex');
  await pool.query(
    `INSERT INTO settings (key, value) VALUES ('token_secret', $1)
     ON CONFLICT (key) DO NOTHING`,
    [created]
  );
  const { rows } = await pool.query(`SELECT value FROM settings WHERE key = 'token_secret'`);
  secretCache = rows[0].value;
  return secretCache;
}

export async function issueToken(userId) {
  const secret = await getSecret();
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30; // 30 days
  const payload = `${userId}.${exp}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return Buffer.from(`${payload}.${sig}`).toString('base64url');
}

export async function verifyToken(token) {
  try {
    const secret = await getSecret();
    const raw = Buffer.from(token, 'base64url').toString('utf8');
    const parts = raw.split('.');
    if (parts.length < 3) return null;
    const sig = parts.pop();
    const payload = parts.join('.');
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const [userId, exp] = payload.split('.');
    if (Number(exp) < Date.now()) return null;
    return userId;
  } catch {
    return null;
  }
}
