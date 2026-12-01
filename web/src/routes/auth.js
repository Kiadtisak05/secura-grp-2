'use strict';
const express = require('express');
const pool = require('../db/pool');
const Passwords = require('../passwords');
const { logAuth } = require('../logger');
const config = require('../config');

const router = express.Router();

// Per-level presentation metadata (drives the shared login view)
const META = {
  1: {
    route: '/Login1', title: 'Login Page 1', level: 'WEAK', badge: 'b-weak', algo: 'Unsalted MD5',
    specs: [
      ['อัลกอริทึม', 'Unsalted MD5 (ไม่มี Salt)'],
      ['กลไกป้องกัน', 'ไม่มี — ไม่จำกัดจำนวนครั้งที่ลองผิด'],
      ['ช่องโหว่ที่ตั้งใจใส่', 'SQL Injection, รหัสผ่านเดาง่าย'],
    ],
    hint: 'user1 / 123456', sessionPage: 'Login Page 1 (Weak - MD5)', pageLog: '/Login1 (Weak)',
  },
  2: {
    route: '/Login2', title: 'Login Page 2', level: 'MODERATE', badge: 'b-moderate', algo: 'Unsalted SHA-256',
    specs: [
      ['อัลกอริทึม', 'Unsalted SHA-256 + Parameterized Query'],
      ['กลไกป้องกัน', 'กัน SQL Injection ได้ แต่ยังไม่มี Lockout / Rate Limiting'],
      ['จุดอ่อนที่เหลือ', 'Online Brute Force / Dictionary และ Offline Cracking ยังเร็ว'],
    ],
    hint: 'user2 / password', sessionPage: 'Login Page 2 (Moderate - SHA-256)', pageLog: '/Login2 (Moderate)',
  },
  3: {
    route: '/Login3', title: 'Login Page 3', level: 'STRONG', badge: 'b-strong', algo: 'Bcrypt (Cost 12)',
    specs: [
      ['อัลกอริทึม', 'Bcrypt (Cost Factor 12) — ช้าโดยออกแบบ ต้าน Offline Cracking'],
      ['กลไกป้องกัน', 'Account Lockout — ล็อกบัญชี 15 นาที หลังกรอกผิด 5 ครั้ง'],
      ['เพิ่มเติม', 'Input Validation, Parameterized Query, Error แบบรวมไม่บอกใบ้'],
    ],
    hint: 'user3 / S3cure!Grp2#2026', sessionPage: 'Login Page 3 (Strong - Bcrypt)', pageLog: '/Login3 (Strong)',
  },
};

const USERNAME_RE = /^[A-Za-z0-9_]{3,32}$/;
const MSG_INVALID = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
const MSG_VALIDATION = 'รูปแบบชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
const MSG_LOCKED = 'บัญชีถูกล็อกชั่วคราวเนื่องจากกรอกผิดหลายครั้ง กรุณาลองใหม่ภายหลัง';

function clientIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip || 'unknown').toString().split(',')[0].trim();
}

function loginTime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const oh = pad(Math.floor(Math.abs(off) / 60));
  const om = pad(Math.abs(off) % 60);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${sign}${oh}:${om}`;
}

function renderLogin(res, level, error) {
  res.render('login', { meta: META[level], error: error || null });
}

function grantSession(req, meta, username) {
  req.session.auth_user = username;
  req.session.auth_page = meta.sessionPage;
  req.session.auth_time = loginTime();
}

// Login Page 1 (Weak): Unsalted MD5 + SQL string concatenation (intentional SQLi). LAB ONLY.
router.get('/Login1', (req, res) => renderLogin(res, 1));
router.post('/Login1', async (req, res) => {
  const meta = META[1];
  const ip = clientIp(req);
  const ua = req.headers['user-agent'] || '';
  const username = req.body.Username || '';
  const password = req.body.Password || '';
  try {
    const md5 = Passwords.md5Hex(password);
    const sql = `SELECT username FROM users_weak WHERE username = '${username}' AND password_hash = '${md5}'`;
    const { rows } = await pool.query(sql);
    if (rows.length > 0) {
      grantSession(req, meta, rows[0].username);
      await logAuth({ ip, page: meta.pageLog, username, result: 'SUCCESS', reason: 'Login successful', userAgent: ua });
      return res.redirect('/Success');
    }
    await logAuth({ ip, page: meta.pageLog, username, result: 'FAILED', reason: 'Invalid credentials', userAgent: ua });
    return renderLogin(res, 1, MSG_INVALID);
  } catch (err) {
    await logAuth({ ip, page: meta.pageLog, username, result: 'FAILED', reason: `Database error: ${err.message}`, userAgent: ua });
    return renderLogin(res, 1, `เกิดข้อผิดพลาด: ${err.message}`);
  }
});

// Login Page 2 (Moderate): Unsalted SHA-256 + parameterized query. No lockout/rate limit.
router.get('/Login2', (req, res) => renderLogin(res, 2));
router.post('/Login2', async (req, res) => {
  const meta = META[2];
  const ip = clientIp(req);
  const ua = req.headers['user-agent'] || '';
  const user = (req.body.Username || '').trim();
  const pass = req.body.Password || '';
  const { rows } = await pool.query('SELECT password_hash FROM users_moderate WHERE username = $1', [user]);
  if (rows.length === 0) {
    await logAuth({ ip, page: meta.pageLog, username: user, result: 'FAILED', reason: 'User not found', userAgent: ua });
    return renderLogin(res, 2, MSG_INVALID);
  }
  const ok = Passwords.timingSafeHexEqual(Passwords.sha256Hex(pass), rows[0].password_hash);
  if (ok) {
    grantSession(req, meta, user);
    await logAuth({ ip, page: meta.pageLog, username: user, result: 'SUCCESS', reason: 'Login successful', userAgent: ua });
    return res.redirect('/Success');
  }
  await logAuth({ ip, page: meta.pageLog, username: user, result: 'FAILED', reason: 'Invalid password', userAgent: ua });
  return renderLogin(res, 2, MSG_INVALID);
});

// Login Page 3 (Strong): Bcrypt cost 12 + account lockout (5 / 15 min) + input validation.
router.get('/Login3', (req, res) => renderLogin(res, 3));
router.post('/Login3', async (req, res) => {
  const meta = META[3];
  const ip = clientIp(req);
  const ua = req.headers['user-agent'] || '';
  const user = (req.body.Username || '').trim();
  const pass = req.body.Password || '';
  if (!USERNAME_RE.test(user) || pass.length < 1 || pass.length > 128) {
    await logAuth({ ip, page: meta.pageLog, username: user, result: 'FAILED', reason: 'Input validation failed', userAgent: ua });
    return renderLogin(res, 3, MSG_VALIDATION);
  }
  const { rows } = await pool.query('SELECT password_hash, failed_attempts, lockout_until FROM users_strong WHERE username = $1', [user]);
  if (rows.length === 0) {
    await logAuth({ ip, page: meta.pageLog, username: user, result: 'FAILED', reason: 'Invalid credentials', userAgent: ua });
    return renderLogin(res, 3, MSG_INVALID);
  }
  const row = rows[0];
  const now = new Date();
  const lockoutUntil = row.lockout_until ? new Date(row.lockout_until) : null;
  if (lockoutUntil && lockoutUntil > now) {
    await logAuth({ ip, page: meta.pageLog, username: user, result: 'FAILED', reason: `Account locked until ${lockoutUntil.toISOString()}`, userAgent: ua });
    return renderLogin(res, 3, MSG_LOCKED);
  }
  if (Passwords.bcryptVerify(pass, row.password_hash)) {
    await pool.query('UPDATE users_strong SET failed_attempts = 0, lockout_until = NULL WHERE username = $1', [user]);
    grantSession(req, meta, user);
    await logAuth({ ip, page: meta.pageLog, username: user, result: 'SUCCESS', reason: 'Login successful', userAgent: ua });
    return res.redirect('/Success');
  }
  let newFailed = row.failed_attempts + 1;
  let newLock = null;
  let reason = `Invalid password (attempt ${newFailed}/${config.maxFailedAttempts})`;
  if (newFailed >= config.maxFailedAttempts) {
    newLock = new Date(now.getTime() + config.lockoutMinutes * 60000).toISOString();
    newFailed = 0;
    reason = `Invalid password - account locked for ${config.lockoutMinutes} minutes`;
  }
  await pool.query('UPDATE users_strong SET failed_attempts = $1, lockout_until = $2 WHERE username = $3', [newFailed, newLock, user]);
  await logAuth({ ip, page: meta.pageLog, username: user, result: 'FAILED', reason, userAgent: ua });
  return renderLogin(res, 3, MSG_INVALID);
});

module.exports = router;
