import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let database;

export function getDatabase() {
  if (database) return database;
  const path = resolve(/* turbopackIgnore: true */ process.env.QUARTAL_DB_PATH || '.quartal-data/quartal.sqlite');
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS stage_updates (
        animal_id TEXT NOT NULL,
        stage INTEGER NOT NULL,
        recorded_at INTEGER NOT NULL,
        PRIMARY KEY (animal_id, stage)
      );
      CREATE TABLE IF NOT EXISTS photos (
        id TEXT PRIMARY KEY,
        animal_id TEXT NOT NULL,
        stage INTEGER NOT NULL,
        digest TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        bytes BLOB NOT NULL,
        UNIQUE (animal_id, stage, digest)
      );
      CREATE TABLE IF NOT EXISTS inspections (
        number INTEGER PRIMARY KEY AUTOINCREMENT,
        id TEXT NOT NULL UNIQUE,
        code_prefix TEXT NOT NULL,
        code TEXT GENERATED ALWAYS AS (code_prefix || '-' || (number + 999)) STORED UNIQUE,
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS inspection_photos (
        id TEXT PRIMARY KEY,
        inspection_id TEXT NOT NULL REFERENCES inspections (id),
        mime_type TEXT NOT NULL,
        bytes BLOB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS redemptions (
        coupon_id TEXT NOT NULL,
        week_start INTEGER NOT NULL,
        redeemed_at INTEGER NOT NULL,
        PRIMARY KEY (coupon_id, week_start)
      );
      CREATE TABLE IF NOT EXISTS accounts (
        email TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('donor', 'panit', 'acara', 'inspector', 'admin')),
        role_version INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        email TEXT NOT NULL REFERENCES accounts(email) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        portal_until INTEGER NOT NULL DEFAULT 0,
        portal_version INTEGER NOT NULL DEFAULT -1
      );
      CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
      CREATE TABLE IF NOT EXISTS auth_attempts (
        scope TEXT NOT NULL,
        email TEXT NOT NULL REFERENCES accounts(email) ON DELETE CASCADE,
        attempts INTEGER NOT NULL,
        locked_until INTEGER NOT NULL,
        PRIMARY KEY (scope, email)
      );
    `);
  } catch (error) {
    db.close();
    throw error;
  }
  database = db;
  return database;
}
