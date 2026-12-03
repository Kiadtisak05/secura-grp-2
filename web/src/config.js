'use strict';
const path = require('path');

// Load the real .env from the repo root (dev-area/.env), which is gitignored.
// Falls back silently if it does not exist (e.g. values supplied by the environment on the Lab PC).
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
// Allow a web-local override (web/.env) for developer convenience.
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const config = {
  port: parseInt(process.env.PORT || '5080', 10),
  serverIp: process.env.SERVER_IP || '127.0.0.1',
  sessionSecret: process.env.SESSION_SECRET || 'grp2-lab-dev-secret-change-me',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'grp2lab',
    user: process.env.DB_USER || 'grp2',
    password: process.env.DB_PASS || '',
  },
  authLogPath: process.env.AUTH_LOG_PATH || path.resolve(__dirname, '../logs/auth.log'),
  // Security control thresholds for Login Page 3 (Strong)
  maxFailedAttempts: 5,
  lockoutMinutes: 15,
  provider: 'postgres',
};

module.exports = config;
