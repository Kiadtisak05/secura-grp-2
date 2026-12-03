'use strict';
const fs = require('fs');
const path = require('path');
const config = require('./config');
const pool = require('./db/pool');

const LOG_HEADER =
  '# Grp2 Application Authentication Log | Timestamp | Client IP | Page | Username | Result | Reason | User-Agent\n';

function ensureLogFile() {
  const dir = path.dirname(config.authLogPath);
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(config.authLogPath)) {
    fs.writeFileSync(config.authLogPath, LOG_HEADER, 'utf8');
  }
}

function tsNow() {
  // 2026-12-01 14:03:22.123 +07:00
  const d = new Date();
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const oh = pad(Math.floor(Math.abs(off) / 60));
  const om = pad(Math.abs(off) % 60);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)} ` +
    `${sign}${oh}:${om}`
  );
}

/**
 * Record one authentication event to logs/auth.log (primary evidence)
 * and the auth_logs table (secondary). Required fields per the brief:
 * Timestamp, IP, URL/page, Username, SUCCESS/FAILED, reason, User-Agent.
 * Logging must never break the login flow.
 */
async function logAuth({ ip, page, username, result, reason, userAgent }) {
  const ts = tsNow();
  const safeUser = String(username || '').replace(/\|/g, '/');
  const line = `${ts} | ${ip} | ${page} | ${safeUser} | ${result} | ${reason} | ${userAgent || ''}`;

  try {
    ensureLogFile();
    fs.appendFileSync(config.authLogPath, line + '\n', 'utf8');
  } catch {
    /* file log failure must not break login */
  }

  try {
    await pool.query(
      `INSERT INTO auth_logs (ts, ip, page, username, result, reason, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [ts, ip, page, safeUser, result, reason, userAgent || '']
    );
  } catch {
    /* table log is secondary evidence; the file is primary */
  }
}

module.exports = { logAuth, ensureLogFile };
