'use strict';
const path = require('path');
const express = require('express');
const session = require('express-session');
const config = require('./src/config');
const { initDb } = require('./src/db/init');
const pool = require('./src/db/pool');

const pagesRouter = require('./src/routes/pages');
const authRouter = require('./src/routes/auth');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');

// Static assets (css, images) served from /public at the web root.
app.use(express.static(path.join(__dirname, 'public')));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use(
  session({
    name: 'Grp2Lab.Session',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 30 * 60 * 1000, sameSite: 'lax' },
  })
);

// Make common values available to every view.
app.use((req, res, next) => {
  res.locals.provider = config.provider;
  res.locals.serverIp = config.serverIp;
  next();
});

app.use('/', pagesRouter);
app.use('/', authRouter);

// Simple health probe (used to confirm the web + DB tier is up).
app.get('/health', async (req, res) => {
  let db = 'down';
  try {
    await pool.query('SELECT 1');
    db = 'up';
  } catch { /* report below */ }
  res.json({ status: db === 'up' ? 'ok' : 'degraded', dbProvider: config.provider, db, time: new Date().toISOString() });
});

// 404
app.use((req, res) => res.status(404).render('error', { code: 404 }));

async function main() {
  try {
    await initDb();
    console.log(`[db] schema + seed ready (provider=${config.provider}, host=${config.db.host}:${config.db.port}/${config.db.database}).`);
  } catch (err) {
    console.error('[db] init failed:', err.message);
    console.error('      Check that PostgreSQL (Docker) is up and .env DB_* values are correct.');
    process.exit(1);
  }
  app.listen(config.port, () => {
    console.log(`[web] SECURA Grp2 listening on http://127.0.0.1:${config.port}`);
  });
}

main();
