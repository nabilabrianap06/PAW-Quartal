import { getDatabase } from './local-db';
import { getPostgres } from './postgres-db';

function parseInspection(row) {
  if (!row) return null;
  const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
  return { ...payload, code: row.code };
}

export async function getSavedInspection(code) {
  const postgres = getPostgres();
  if (postgres) {
    const { rows } = await postgres.query('SELECT code, payload FROM quartal.inspections WHERE code = $1', [code]);
    return parseInspection(rows[0]);
  }
  return parseInspection(getDatabase().prepare('SELECT code, payload FROM inspections WHERE code = ?').get(code));
}

export async function getRecentInspections(limit = 3) {
  const postgres = getPostgres();
  const rows = postgres
    ? (await postgres.query('SELECT code, payload FROM quartal.inspections ORDER BY number DESC LIMIT $1', [limit])).rows
    : getDatabase().prepare('SELECT code, payload FROM inspections ORDER BY number DESC LIMIT ?').all(limit);
  return rows.map(parseInspection);
}

export async function saveInspection(id, prefix, payload, photos) {
  const postgres = getPostgres();
  if (postgres) {
    const db = await postgres.connect();
    try {
      await db.query('BEGIN');
      const inserted = await db.query(
        `INSERT INTO quartal.inspections (id, code_prefix, payload) VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING RETURNING code, payload`,
        [id, prefix, JSON.stringify(payload)],
      );
      for (const photo of inserted.rowCount ? photos : []) {
        await db.query('INSERT INTO quartal.inspection_photos VALUES ($1, $2, $3, $4)', [photo.id, id, photo.type, photo.bytes]);
      }
      const saved = inserted.rows[0] ?? (await db.query(
        'SELECT code, payload FROM quartal.inspections WHERE id = $1', [id],
      )).rows[0];
      await db.query('COMMIT');
      return parseInspection(saved);
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
  }

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const inserted = db.prepare(
      `INSERT INTO inspections (id, code_prefix, payload) VALUES (?, ?, ?)
       ON CONFLICT (id) DO NOTHING RETURNING code, payload`,
    ).get(id, prefix, JSON.stringify(payload));
    const insertPhoto = db.prepare('INSERT INTO inspection_photos VALUES (?, ?, ?, ?)');
    for (const photo of inserted ? photos : []) insertPhoto.run(photo.id, id, photo.type, photo.bytes);
    const saved = inserted ?? db.prepare('SELECT code, payload FROM inspections WHERE id = ?').get(id);
    db.exec('COMMIT');
    return parseInspection(saved);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
