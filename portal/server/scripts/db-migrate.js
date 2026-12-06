// Applies server/schema.sql to the database the app already uses, without
// creating or dropping anything.
//
//   npm run db:migrate
//
// This is the upgrade step when you already have a database with members in it:
// every statement in schema.sql is guarded with IF NOT EXISTS, so existing
// tables and rows are left alone and only missing tables/indexes are added.

import fs from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import { getConfig, describeTarget, describeDbError, databaseName, ROOT_DIR } from '../db.js';

const SCHEMA_FILE = path.join(ROOT_DIR, 'server', 'schema.sql');
const EXPECTED_TABLES = ['users', 'settings'];

async function countUsers(client) {
  try {
    const { rows } = await client.query('SELECT count(*)::int AS users FROM users');
    return rows[0].users;
  } catch (err) {
    if (err.code === '42P01') return null; // users table does not exist yet
    throw err;
  }
}

async function main() {
  const target = describeTarget();
  console.log(`PostgreSQL : ${target.where}`);
  console.log(`Database   : ${databaseName()}`);
  console.log(`User       : ${target.user}`);
  console.log('');

  const schema = fs.readFileSync(SCHEMA_FILE, 'utf8');
  const client = new Client(getConfig());
  await client.connect();
  try {
    const before = await countUsers(client);
    console.log(
      before === null
        ? 'No users table yet: this database is empty.'
        : `Members before the migration: ${before}`
    );

    await client.query(schema); // guarded statements, safe to run repeatedly

    const after = await countUsers(client);
    const tables = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = ANY($1::text[])
       ORDER BY table_name`,
      [EXPECTED_TABLES]
    );
    const present = tables.rows.map((row) => row.table_name);

    console.log(`Schema applied. Tables present: ${present.join(', ') || 'none'}`);
    console.log(`Members after the migration: ${after}`);
    const missing = EXPECTED_TABLES.filter((t) => !present.includes(t));
    if (missing.length > 0) {
      console.error(`Missing tables after the migration: ${missing.join(', ')}`);
      process.exitCode = 1;
      return;
    }
    if (before !== null && after !== before) {
      console.error('Warning: the member count changed during the migration. Check the users table.');
      process.exitCode = 1;
      return;
    }
    console.log('');
    console.log('Done. Existing accounts were kept. Start the app with: npm start');
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('');
  console.error('Migration failed.');
  console.error(describeDbError(err));
  process.exitCode = 1;
});
