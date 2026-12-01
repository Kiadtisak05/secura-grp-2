'use strict';
const { Pool } = require('pg');
const config = require('../config');

// Single shared PostgreSQL connection pool for the whole app.
const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  // A pooled idle client errored — log but never crash the auth flow.
  console.error('[db] unexpected idle client error:', err.message);
});

module.exports = pool;
