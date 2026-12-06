// Optional demo data: adds a few members with real Codeforces handles so the
// leaderboard and the Community Rank card have rows to show.
//
//   npm run db:seed
//   npm run db:seed -- --remove    (deletes the demo members again)
//
// Safe to run more than once: members that already exist are skipped. The demo
// accounts get a random passcode, so nobody can sign in with them; they exist
// only to populate the ranking.

import crypto from 'node:crypto';
import { createUser, findByEmail } from '../store.js';
import { getPool, closePool, describeDbError } from '../db.js';

const DEMO_MEMBERS = [
  { fullName: 'Demo - tourist', email: 'demo.tourist@example.invalid', handle: 'tourist' },
  { fullName: 'Demo - Benq', email: 'demo.benq@example.invalid', handle: 'Benq' },
  { fullName: 'Demo - Petr', email: 'demo.petr@example.invalid', handle: 'Petr' },
  { fullName: 'Demo - Fefer_Ivan', email: 'demo.fefer@example.invalid', handle: 'Fefer_Ivan' },
];

async function remove() {
  const pool = await getPool();
  const emails = DEMO_MEMBERS.map((member) => member.email.toLowerCase());
  const result = await pool.query('DELETE FROM users WHERE lower(email) = ANY($1::text[])', [emails]);
  console.log(`Removed ${result.rowCount} demo member(s).`);
}

async function seed() {
  let added = 0;
  for (const member of DEMO_MEMBERS) {
    if (await findByEmail(member.email)) {
      console.log(`skip  ${member.handle} (already there)`);
      continue;
    }
    await createUser({ ...member, password: crypto.randomBytes(24).toString('hex') });
    added += 1;
    console.log(`added ${member.handle}`);
  }
  console.log(`Done. ${added} demo member(s) added.`);
}

const run = process.argv.includes('--remove') ? remove : seed;
run()
  .then(() => closePool())
  .catch(async (err) => {
    console.error('Seeding failed.');
    console.error(describeDbError(err));
    await closePool();
    process.exitCode = 1;
  });
