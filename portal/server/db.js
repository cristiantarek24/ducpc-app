// PostgreSQL connection layer (pg driver).
// Every connection setting is read from the .env file at the project root, so
// `npm start`, `npm run server` and the db:* scripts all use the same values.
// See .env.example for every supported setting.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.join(__dirname, '..');

dotenv.config({ path: path.join(ROOT_DIR, '.env'), quiet: true });

const { Pool, Client } = pg;

function bool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return /^(1|true|yes|on)$/i.test(String(value).trim());
}

function sslOption(sslMode) {
  // Providers such as Neon, Supabase or Railway hand out certificates that are
  // not in the local trust store, so verification stays off unless the
  // connection string explicitly asks for it.
  const verify = /verify-(ca|full)/i.test(sslMode || '');
  return { rejectUnauthorized: bool(process.env.PGSSL_REJECT_UNAUTHORIZED, verify) };
}

// Builds a pg config. DATABASE_URL wins when it is set; otherwise the PG*
// variables are used. Nothing here is machine specific.
export function getConfig() {
  const url = String(process.env.DATABASE_URL || '').trim();
  const common = {
    max: Number(process.env.PG_POOL_MAX || 10),
    connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS || 10000),
    idleTimeoutMillis: 30000,
    application_name: 'icpc-damanhour-portal',
  };

  if (url) {
    const sslMode = (url.match(/[?&]sslmode=([a-z-]+)/i) || [])[1];
    const config = { connectionString: url, ...common };
    if (bool(process.env.PGSSL, sslMode ? sslMode.toLowerCase() !== 'disable' : false)) {
      config.ssl = sslOption(sslMode);
    }
    return config;
  }

  const config = {
    host: String(process.env.PGHOST || 'localhost').trim(),
    port: Number(process.env.PGPORT || 5432),
    database: String(process.env.PGDATABASE || 'icpc_damanhour').trim(),
    user: String(process.env.PGUSER || 'postgres').trim(),
    password: process.env.PGPASSWORD || '',
    ...common,
  };
  if (bool(process.env.PGSSL, false)) config.ssl = sslOption(null);
  return config;
}

// The database the app talks to, without opening a connection.
export function databaseName() {
  const url = String(process.env.DATABASE_URL || '').trim();
  if (url) {
    try {
      return decodeURIComponent(new URL(url).pathname.replace(/^\//, '')) || 'postgres';
    } catch {
      return '(from DATABASE_URL)';
    }
  }
  return String(process.env.PGDATABASE || 'icpc_damanhour').trim();
}

// Host/user summary for logs and the health endpoint. Never includes a password.
export function describeTarget() {
  const url = String(process.env.DATABASE_URL || '').trim();
  if (url) {
    try {
      const parsed = new URL(url);
      return {
        where: `${parsed.hostname}${parsed.port ? `:${parsed.port}` : ''}`,
        database: databaseName(),
        user: decodeURIComponent(parsed.username || '') || '(from DATABASE_URL)',
      };
    } catch {
      return { where: '(from DATABASE_URL)', database: databaseName(), user: '(from DATABASE_URL)' };
    }
  }
  return {
    where: `${String(process.env.PGHOST || 'localhost').trim()}:${Number(process.env.PGPORT || 5432)}`,
    database: databaseName(),
    user: String(process.env.PGUSER || 'postgres').trim(),
  };
}

// Same config, pointed at another database. Used by the setup script, which
// has to reach the maintenance database before it can create ours.
export function configForDatabase(database) {
  const config = getConfig();
  if (config.connectionString) {
    const parsed = new URL(config.connectionString);
    parsed.pathname = `/${database}`;
    return { ...config, connectionString: parsed.toString() };
  }
  return { ...config, database };
}

let poolPromise = null;

// One shared pool. A failed connect is not cached, so fixing .env and retrying
// works without restarting the process.
export async function getPool() {
  if (!poolPromise) {
    const pool = new Pool(getConfig());
    pool.on('error', (err) => {
      console.error('[db] idle client error:', err.message);
    });
    poolPromise = pool
      .query('SELECT 1')
      .then(() => pool)
      .catch(async (err) => {
        poolPromise = null;
        await pool.end().catch(() => {});
        throw err;
      });
  }
  return poolPromise;
}

export async function closePool() {
  if (!poolPromise) return;
  const pool = await poolPromise.catch(() => null);
  poolPromise = null;
  if (pool) await pool.end().catch(() => {});
}

// Opens a single client and closes it again (used by the db:* scripts).
export async function connectOnce(overrides = {}) {
  const client = new Client({ ...getConfig(), ...overrides });
  await client.connect();
  return client;
}

const NETWORK_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'ECONNRESET',
  'ECONNCLOSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
]);

// True for anything that came from the database (connection or SQL error), so
// routes can answer 503 instead of blaming Codeforces or returning a 500.
export function isDbError(err) {
  if (!err) return false;
  const code = err.code || err.cause?.code;
  if (NETWORK_CODES.has(code)) return true;
  if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) return true; // SQLSTATE
  return /password authentication failed|does not exist|Connection terminated|connection terminated|timeout expired|self.signed certificate|certificate/i.test(
    err.message || ''
  );
}

// Turns driver errors into a message that says what to check in .env or in the
// database itself. The original driver text stays in front.
export function describeDbError(err) {
  const raw = (err && (err.message || String(err))) || String(err);
  const code = (err && (err.code || err.cause?.code)) || '';

  let hint = '';
  if (code === '28P01' || /password authentication failed/i.test(raw)) {
    hint = 'PostgreSQL rejected the login. Check PGUSER and PGPASSWORD (or the user and password inside DATABASE_URL).';
  } else if (code === '28000' || /role .* does not exist/i.test(raw)) {
    hint = 'That login role does not exist. Check PGUSER, or create the role in psql: CREATE ROLE name LOGIN PASSWORD \'...\';';
  } else if (code === '3D000') {
    hint = 'The database does not exist yet. Run `npm run db:init` once to create it.';
  } else if (code === '42P01' || /relation .* does not exist/i.test(raw)) {
    hint = 'The tables are missing. Run `npm run db:init` once to create them.';
  } else if (code === '42501' || /permission denied/i.test(raw)) {
    hint = 'The login has no rights on this database. Use a role that owns it, or grant the needed privileges.';
  } else if (code === '53300' || /too many clients/i.test(raw)) {
    hint = 'PostgreSQL is out of connections. Lower PG_POOL_MAX in .env, or use a connection pooler.';
  } else if (code === 'ECONNREFUSED' || /ECONNREFUSED/i.test(raw)) {
    hint = 'Nothing is listening on that host and port. Check that PostgreSQL is running and that PGHOST/PGPORT are right.';
  } else if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    hint = 'The host name could not be resolved. Check PGHOST (or the host inside DATABASE_URL).';
  } else if (code === 'ETIMEDOUT' || /timeout expired|Connection terminated due to connection timeout/i.test(raw)) {
    hint = 'The connection timed out. The server may be unreachable, or it may require SSL: set PGSSL=true.';
  } else if (/self.signed certificate|certificate/i.test(raw)) {
    hint = 'The server certificate was rejected. Set PGSSL_REJECT_UNAUTHORIZED=false for a self-signed certificate.';
  } else if (/SSL|does not support SSL/i.test(raw)) {
    hint = 'SSL mismatch. Set PGSSL=true for a hosted provider, or PGSSL=false for a local server without SSL.';
  }

  return hint ? `${raw} — ${hint}` : raw;
}
