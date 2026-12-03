import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DEMO_COUPONS } from './data';
import { weekRangeWIB } from './week';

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
      CREATE TABLE IF NOT EXISTS redemptions (
        coupon_id TEXT NOT NULL,
        week_start INTEGER NOT NULL,
        redeemed_at INTEGER NOT NULL,
        PRIMARY KEY (coupon_id, week_start)
      );
    `);
  } catch (error) {
    db.close();
    throw error;
  }
  database = db;
  return database;
}

export function redeemCoupon(id, now = new Date()) {
  if (!DEMO_COUPONS.includes(id)) return { status: 'unknown', id };

  const db = getDatabase();
  const week = weekRangeWIB(now).start.getTime();
  // Keep the existing example of a coupon already used in the current week.
  const redeemedAt = id === 'KPN-0311' ? Math.min(week + 675 * 60_000, now.getTime()) : now.getTime();
  const { changes } = db.prepare(`
    INSERT INTO redemptions (coupon_id, week_start, redeemed_at)
    VALUES (?, ?, ?) ON CONFLICT (coupon_id, week_start) DO NOTHING
  `).run(id, week, redeemedAt);
  const saved = db.prepare(`
    SELECT redeemed_at FROM redemptions WHERE coupon_id = ? AND week_start = ?
  `).get(id, week);
  const status = changes && id !== 'KPN-0311' ? 'redeemed' : 'used';
  return { status, id, at: saved.redeemed_at };
}
