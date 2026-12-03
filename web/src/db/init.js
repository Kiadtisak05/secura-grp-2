'use strict';
const pool = require('./pool');
const Passwords = require('../passwords');
const { ensureLogFile } = require('../logger');

// Seed accounts (same as the DBA schema).
// Login 1 & 2 use top-of-RockYou passwords on purpose so online/offline attacks succeed.
// Login 3 uses complex passwords that are NOT in common wordlists, so attacks must fail.
const WEAK_SEED = [
  ['user1', '123456'],
  ['alice', 'qwerty'],
  ['bob', 'letmein'],
];
const MODERATE_SEED = [
  ['user2', 'password'],
  ['alice', 'password123'],
  ['bob', 'football'],
];
const STRONG_SEED = [
  ['user3', 'S3cure!Grp2#2026'],
  ['alice', 'C0mplex!Pass#99'],
  ['bob', 'Tr7$kQ9!mZ2x'],
];

const DDL = [
  `CREATE TABLE IF NOT EXISTS users_weak (
     username      TEXT PRIMARY KEY,
     password_hash TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS users_moderate (
     username      TEXT PRIMARY KEY,
     password_hash TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS users_strong (
     username        TEXT PRIMARY KEY,
     password_hash   TEXT NOT NULL,
     failed_attempts INTEGER NOT NULL DEFAULT 0,
     lockout_until   TEXT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS auth_logs (
     ts         TEXT NOT NULL,
     ip         TEXT NOT NULL,
     page       TEXT NOT NULL,
     username   TEXT NOT NULL,
     result     TEXT NOT NULL,
     reason     TEXT NOT NULL,
     user_agent TEXT NOT NULL
   )`,
];

async function seedTable(client, table, seed, hashFn) {
  for (const [username, password] of seed) {
    await client.query(
      `INSERT INTO ${table} (username, password_hash) VALUES ($1, $2)
       ON CONFLICT (username) DO NOTHING`,
      [username, hashFn(password)]
    );
  }
}

async function seedStrong(client) {
  for (const [username, password] of STRONG_SEED) {
    // Bcrypt salt is random per run, so only insert if the row is absent.
    const { rows } = await client.query(
      'SELECT 1 FROM users_strong WHERE username = $1',
      [username]
    );
    if (rows.length) continue;
    await client.query(
      `INSERT INTO users_strong (username, password_hash, failed_attempts, lockout_until)
       VALUES ($1, $2, 0, NULL)`,
      [username, Passwords.bcryptHash(password)]
    );
  }
}

async function initDb() {
  const client = await pool.connect();
  try {
    for (const ddl of DDL) await client.query(ddl);
    await seedTable(client, 'users_weak', WEAK_SEED, Passwords.md5Hex);
    await seedTable(client, 'users_moderate', MODERATE_SEED, Passwords.sha256Hex);
    await seedStrong(client);
  } finally {
    client.release();
  }
  ensureLogFile();
}

module.exports = { initDb, WEAK_SEED, MODERATE_SEED, STRONG_SEED };

// Allow `npm run init-db` as a standalone step.
if (require.main === module) {
  initDb()
    .then(() => {
      console.log('[db] schema + seed ready.');
      return pool.end();
    })
    .catch((err) => {
      console.error('[db] init failed:', err.message);
      process.exit(1);
    });
}
