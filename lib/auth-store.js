import { getDatabase } from './local-db';
import { getPostgres } from './postgres-db';

async function query(sql, params = []) {
  const postgres = getPostgres();
  if (postgres) return (await postgres.query(sql, params)).rows;
  if (process.env.VERCEL) throw new Error('Quartal authentication requires a shared database on Vercel.');

  const ordered = [];
  const statement = sql.replaceAll('quartal.', '').replace(/\$(\d+)/g, (_, position) => {
    const value = params[Number(position) - 1];
    ordered.push(typeof value === 'boolean' ? Number(value) : value);
    return '?';
  });
  return getDatabase().prepare(statement).all(...ordered);
}

export async function findAccount(email) {
  const [account] = await query('SELECT * FROM quartal.accounts WHERE email = $1', [email]);
  return account || null;
}

export async function createAccount(email, name, passwordHash, role) {
  const [account] = await query(
    "INSERT INTO quartal.accounts (email, name, password_hash, role) VALUES ($1, $2, $3, $4) " +
    "ON CONFLICT (email) DO NOTHING RETURNING email, name, role",
    [email, name, passwordHash, role],
  );
  return account || null;
}

export function listAccounts() {
  return query('SELECT email, name, role FROM quartal.accounts ORDER BY name, email');
}

export async function updateRole(session, email, role) {
  const [account] = await query(
    "UPDATE quartal.accounts SET role = $3, role_version = role_version + 1 " +
    "WHERE email = $2 AND email <> $1 AND EXISTS (" +
    "  SELECT 1 FROM quartal.sessions AS s JOIN quartal.accounts AS actor ON actor.email = s.email " +
    "  WHERE s.token_hash = $4 AND actor.email = $1 AND actor.role = 'admin' " +
    "    AND s.expires_at > $5 AND s.portal_until > $5 AND s.portal_version = actor.role_version" +
    ") RETURNING email, name, role",
    [session.email, email, role, session.tokenHash, Date.now()],
  );
  return account || null;
}

export async function insertSession(hash, email, expiresAt) {
  await query('DELETE FROM quartal.sessions WHERE expires_at <= $1', [Date.now()]);
  await query('INSERT INTO quartal.sessions (token_hash, email, expires_at) VALUES ($1, $2, $3)', [hash, email, expiresAt]);
}

export async function readSession(hash, now) {
  const [session] = await query(
    "SELECT a.email, a.name, a.role, a.role_version, s.portal_until, s.portal_version " +
    "FROM quartal.sessions AS s JOIN quartal.accounts AS a ON a.email = s.email " +
    "WHERE s.token_hash = $1 AND s.expires_at > $2",
    [hash, now],
  );
  return session || null;
}

export function removeSession(hash) {
  return query('DELETE FROM quartal.sessions WHERE token_hash = $1', [hash]);
}

export function setPortalGrant(session, until) {
  return query(
    'UPDATE quartal.sessions SET portal_until = $2, portal_version = $3 WHERE token_hash = $1',
    [session.tokenHash, until, session.role_version],
  );
}

export async function readAttempts(scope, email) {
  const [state] = await query('SELECT attempts, locked_until FROM quartal.auth_attempts WHERE scope = $1 AND email = $2', [scope, email]);
  return state;
}

export async function recordAttempt(scope, email, correct, maxAttempts, duration) {
  const now = Date.now();
  // A single upsert serializes attempts for this account, including when requests run on different instances.
  const [state] = await query(
    "INSERT INTO quartal.auth_attempts AS counter (scope, email, attempts, locked_until) " +
    "VALUES ($1, $2, CASE WHEN $3 THEN 0 ELSE 1 END, 0) " +
    "ON CONFLICT (scope, email) DO UPDATE SET " +
    "  attempts = CASE " +
    "    WHEN counter.locked_until > $4 THEN counter.attempts " +
    "    WHEN $3 THEN 0 WHEN counter.locked_until > 0 THEN 1 ELSE counter.attempts + 1 END, " +
    "  locked_until = CASE " +
    "    WHEN counter.locked_until > $4 THEN counter.locked_until " +
    "    WHEN NOT $3 AND counter.locked_until = 0 AND counter.attempts + 1 >= $5 THEN $6 ELSE 0 END " +
    "RETURNING attempts, locked_until",
    [scope, email, correct, now, maxAttempts, now + duration],
  );
  return state;
}
