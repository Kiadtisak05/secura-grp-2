-- ============================================================
-- SECURA — Grp2 Build & Breach : PostgreSQL schema (DDL)
-- The Node app auto-creates and seeds these tables on startup.
-- This file documents the structure and allows manual setup:
--   psql -h localhost -p 5433 -U grp2 -d grp2lab -f database/schema.sql
-- ============================================================

-- Login 1 (Weak): Unsalted MD5
CREATE TABLE IF NOT EXISTS users_weak (
    username      TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL            -- MD5 hex (32 chars), no salt
);

-- Login 2 (Moderate): Unsalted SHA-256
CREATE TABLE IF NOT EXISTS users_moderate (
    username      TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL            -- SHA-256 hex (64 chars), no salt
);

-- Login 3 (Strong): Bcrypt cost 12 + lockout counters
CREATE TABLE IF NOT EXISTS users_strong (
    username        TEXT PRIMARY KEY,
    password_hash   TEXT NOT NULL,         -- Bcrypt $2a$12$... (60 chars)
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    lockout_until   TEXT NULL              -- ISO-8601; NULL = not locked
);

-- Application authentication log (pairs with web/logs/auth.log)
CREATE TABLE IF NOT EXISTS auth_logs (
    ts         TEXT NOT NULL,
    ip         TEXT NOT NULL,
    page       TEXT NOT NULL,
    username   TEXT NOT NULL,
    result     TEXT NOT NULL,             -- SUCCESS or FAILED
    reason     TEXT NOT NULL,
    user_agent TEXT NOT NULL
);
