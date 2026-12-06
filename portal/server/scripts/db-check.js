// Checks the PostgreSQL connection and reports what the app will use.
//
//   npm run db:check
//
// Prints the server, database, login, row counts and version. Exits with a
// non-zero code and a hint if the connection fails.

import { Client } from 'pg';
import { getConfig, describeTarget, describeDbError } from '../db.js';

async function main() {
  const target = describeTarget();
  const client = new Client(getConfig());
  await client.connect();
  try {
    const info = await client.query(`
      SELECT version()                                          AS version,
             current_database()                                 AS database,
             current_user                                       AS "user",
             coalesce(inet_server_addr()::text, 'local socket') AS host,
             inet_server_port()                                 AS port,
             (SELECT count(*)::int FROM users)                  AS users,
             (SELECT count(*)::int FROM settings)               AS settings`);

    let ssl = 'not reported by this server';
    try {
      const row = await client.query(
        'SELECT coalesce(ssl, false) AS ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()'
      );
      if (row.rows[0]) ssl = row.rows[0].ssl ? 'on' : 'off';
    } catch {
      // managed providers sometimes hide pg_stat_ssl; the rest still works
    }

    const row = info.rows[0];
    console.log('Connected.');
    console.log(`  Server   : ${row.host}${row.port ? `:${row.port}` : ''} (configured as ${target.where})`);
    console.log(`  Database : ${row.database}`);
    console.log(`  User     : ${row.user}`);
    console.log(`  Users    : ${row.users}`);
    console.log(`  Settings : ${row.settings} row(s)`);
    console.log(`  SSL      : ${ssl}`);
    console.log(`  Version  : ${String(row.version).split(',')[0].trim()}`);
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Connection check failed.');
  console.error(describeDbError(err));
  process.exitCode = 1;
});
