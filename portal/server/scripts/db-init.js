// Creates the database named in .env (if it is missing) and applies
// server/schema.sql to it. Safe to run more than once.
//
//   npm run db:init
//
// Connection settings come from the .env file at the project root.

import fs from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import {
  getConfig,
  configForDatabase,
  describeTarget,
  describeDbError,
  databaseName,
  ROOT_DIR,
} from '../db.js';

const SCHEMA_FILE = path.join(ROOT_DIR, 'server', 'schema.sql');

function quoteIdent(name) {
  return `"${String(name).replace(/"/g, '""')}"`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connect(config, attempts = 1) {
  let lastError;
  for (let i = 1; i <= attempts; i += 1) {
    const client = new Client(config);
    try {
      await client.connect();
      return client;
    } catch (err) {
      lastError = err;
      await client.end().catch(() => {});
      if (i < attempts) await sleep(1500);
    }
  }
  throw lastError;
}

async function main() {
  const target = describeTarget();
  const database = databaseName();
  const config = getConfig();

  console.log(`PostgreSQL : ${target.where}`);
  console.log(`Database   : ${database}`);
  console.log(`User       : ${target.user}`);
  console.log('');

  // 1. Create the database when it does not exist yet. CREATE DATABASE cannot
  //    run from inside the database being created, so this step talks to the
  //    maintenance database ("postgres" unless PG_MAINTENANCE_DB says otherwise).
  const maintenanceDb = String(process.env.PG_MAINTENANCE_DB || 'postgres').trim();
  let admin = null;
  try {
    admin = await connect(configForDatabase(maintenanceDb));
  } catch (err) {
    if (err.code === '3D000') {
      console.log(
        `Cannot open the "${maintenanceDb}" database to check for ${quoteIdent(database)}; skipping the create step.`
      );
    } else {
      throw err;
    }
  }

  if (admin) {
    try {
      const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
      if (found.rowCount === 0) {
        console.log(`Creating database ${quoteIdent(database)} ...`);
        try {
          await admin.query(`CREATE DATABASE ${quoteIdent(database)}`);
          console.log('Database created.');
        } catch (err) {
          if (err.code === '42501') {
            throw new Error(
              `The login "${target.user}" is not allowed to create databases. Create "${database}" in your provider's dashboard (or with another role), then set PGDATABASE to its name.`
            );
          }
          throw err;
        }
      } else {
        console.log('Database already exists, nothing to create.');
      }
    } finally {
      await admin.end().catch(() => {});
    }
  }

  // 2. Apply the schema to the app's database.
  const schema = fs.readFileSync(SCHEMA_FILE, 'utf8');
  const client = await connect(configForDatabase(database), 5); // a fresh database can take a moment
  try {
    await client.query(schema); // every statement is guarded, so this repeats safely
    const tables = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name IN ('users', 'settings')
       ORDER BY table_name`
    );
    console.log(
      `Schema applied. Tables present: ${tables.rows.map((row) => row.table_name).join(', ') || 'none'}`
    );
    console.log('');
    console.log('Done. You can start the app with: npm start');
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('');
  console.error('Database setup failed.');
  console.error(describeDbError(err));
  process.exitCode = 1;
});
