'use strict';
const express = require('express');
const pool = require('./../db/pool');

const router = express.Router();

const HASH_SOURCES = [
  ['users_weak', 'Login1-Weak-MD5', 'md5'],
  ['users_moderate', 'Login2-Moderate-SHA256', 'sha256'],
  ['users_strong', 'Login3-Strong-Bcrypt', 'bcrypt'],
];

async function exportAllHashes() {
  const out = [];
  for (const [table, page, type] of HASH_SOURCES) {
    const { rows } = await pool.query(`SELECT username, password_hash FROM ${table} ORDER BY username`);
    for (const r of rows) out.push({ page, type, user: r.username, hash: r.password_hash });
  }
  return out;
}

// Home / landing dashboard
router.get('/', (req, res) => res.render('index'));

// Shared login-success page (all three login pages redirect here)
router.get('/Success', (req, res) => {
  const authUser = req.session.auth_user;
  if (!authUser) return res.redirect('/');
  res.render('success', {
    authUser,
    authPage: req.session.auth_page || '-',
    authTime: req.session.auth_time || '-',
  });
});

// Logout
router.get('/Logout', (req, res) => {
  req.session.destroy(() => res.render('logout'));
});

// Export password hashes (simulates a DB dump for the offline attack)
router.get('/ExportHashes', async (req, res) => {
  const rows = await exportAllHashes();
  res.render('export', { rows });
});

router.get('/ExportHashes/download', async (req, res) => {
  const type = (req.query.type || '').toLowerCase();
  const rows = await exportAllHashes();
  const hashes = rows.filter((r) => r.type === type).map((r) => r.hash);
  if (!hashes.length) return res.status(404).send('unknown hash type');
  const body = hashes.join('\n') + '\n';
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="hashes_${type}.txt"`);
  res.send(body);
});

module.exports = router;
