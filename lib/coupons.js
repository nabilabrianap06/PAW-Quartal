import { demoCouponsFor } from './data';
import { getDatabase } from './local-db';
import { getPostgres } from './postgres-db';
import { weekRangeWIB } from './week';

export async function redeemCoupon(id, location, now = new Date()) {
  if (!demoCouponsFor(location).includes(id)) return { status: 'unknown', id };

  const week = weekRangeWIB(now).start.getTime();
  const alreadyUsedExample = id === 'KPN-0311';
  const redeemedAt = alreadyUsedExample ? Math.min(week + 675 * 60_000, now.getTime()) : now.getTime();
  const postgres = getPostgres();

  if (postgres) {
    const inserted = await postgres.query(
      `INSERT INTO quartal.redemptions (coupon_id, week_start, redeemed_at)
       VALUES ($1, $2, $3) ON CONFLICT (coupon_id, week_start) DO NOTHING
       RETURNING redeemed_at`,
      [id, week, redeemedAt],
    );
    const saved = inserted.rows[0] ?? (await postgres.query(
      'SELECT redeemed_at FROM quartal.redemptions WHERE coupon_id = $1 AND week_start = $2',
      [id, week],
    )).rows[0];

    return {
      status: inserted.rowCount && !alreadyUsedExample ? 'redeemed' : 'used',
      id,
      at: Number(saved.redeemed_at),
    };
  }

  const db = getDatabase();
  const { changes } = db.prepare(
    `INSERT INTO redemptions (coupon_id, week_start, redeemed_at)
     VALUES (?, ?, ?) ON CONFLICT (coupon_id, week_start) DO NOTHING`,
  ).run(id, week, redeemedAt);
  const saved = db.prepare(
    'SELECT redeemed_at FROM redemptions WHERE coupon_id = ? AND week_start = ?',
  ).get(id, week);

  return {
    status: changes && !alreadyUsedExample ? 'redeemed' : 'used',
    id,
    at: saved.redeemed_at,
  };
}
