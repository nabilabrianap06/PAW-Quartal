import { Pool } from 'pg';

let pool;

export function getPostgres() {
  const connectionString = process.env.QUARTAL_DATABASE_URL;
  if (!connectionString) return null;

  if (!pool) {
    pool = new Pool({ connectionString, max: 3, connectionTimeoutMillis: 10_000 });
    pool.on('error', error => console.error('Quartal PostgreSQL idle connection error', error.code));
  }
  return pool;
}
