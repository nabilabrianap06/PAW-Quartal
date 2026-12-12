import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { DEMO_ACCOUNT } from './data';
import { DEMO_LOGINS, EMAIL_RE } from './session';
import {
  createAccount, findAccount, insertSession, readAttempts, readSession, recordAttempt, removeSession,
} from './auth-store';

const COOKIE = 'quartal_session';
const SESSION_SECONDS = 24 * 60 * 60;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
const LOGIN_ATTEMPTS = 10;
const derive = promisify(scrypt);
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 48 * 1024 * 1024 };
const digest = value => createHash('sha256').update(value).digest('hex');

export const localDemoEnabled = () => !process.env.VERCEL && !process.env.QUARTAL_DATABASE_URL;

let demoSeed;

export function seedDemoAccounts() {
  if (!localDemoEnabled()) return;
  demoSeed ||= (async () => {
    const passwordHash = await hashPassword(DEMO_ACCOUNT.password);
    for (const { email, name, role } of DEMO_LOGINS) {
      await createAccount(email, name, passwordHash, role);
    }
  })().catch(error => {
    demoSeed = undefined;
    throw error;
  });
  return demoSeed;
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64, scryptOptions);
  return salt + '.' + hash.toString('hex');
}

async function verifyPassword(password, passwordHash) {
  const [salt, expected] = passwordHash?.split('.') ?? ['quartal-invalid-account', '0'.repeat(128)];
  const actual = await derive(password, salt, 64, scryptOptions);
  return Boolean(passwordHash) && timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}

export function normalizeEmail(email) {
  const clean = typeof email === 'string' ? email.trim().toLowerCase() : '';
  return clean.length <= 254 && EMAIL_RE.test(clean) ? clean : null;
}

export function reservedEmail(email) {
  return DEMO_LOGINS.some(demo => demo.email === email) ||
    email === normalizeEmail(process.env.QUARTAL_BOOTSTRAP_ADMIN_EMAIL);
}

export async function authenticate(email, password) {
  await seedDemoAccounts();
  const account = await findAccount(email);
  if (account) {
    const previous = await readAttempts('login', email);
    if (Number(previous?.locked_until) > Date.now()) return { locked: true };
    const correct = await verifyPassword(password, account.password_hash);
    const state = await recordAttempt('login', email, correct, LOGIN_ATTEMPTS, LOGIN_LOCK_MS);
    if (Number(state.locked_until) > Date.now()) return { locked: true };
    return { account: correct ? account : null };
  }

  const bootstrapPassword = process.env.QUARTAL_BOOTSTRAP_ADMIN_PASSWORD;
  if (email === normalizeEmail(process.env.QUARTAL_BOOTSTRAP_ADMIN_EMAIL) &&
      !DEMO_LOGINS.some(demo => demo.email === email) && bootstrapPassword?.length >= 16 &&
      timingSafeEqual(Buffer.from(digest(password), 'hex'), Buffer.from(digest(bootstrapPassword), 'hex'))) {
    // The bootstrap credentials can create the first account once. Later logins use the stored password and role.
    const created = await createAccount(email, 'Quartal Administrator', await hashPassword(password), 'admin');
    if (created) return { account: created };
  }
  await verifyPassword(password);
  return { account: null };
}

export function publicAccount(account) {
  if (!account) return null;
  const { name, email, role } = account;
  return { name, email, role };
}

export function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function sameOriginError(request) {
  const host = request.headers.get('host');
  const protocol = process.env.VERCEL ? 'https:' : new URL(request.url).protocol;
  // Next.js may normalize the URL hostname to localhost even when the browser used 127.0.0.1.
  const target = host && URL.parse(protocol + '//' + host);
  if (!target || request.headers.get('origin') !== target.origin) return json({ error: 'Invalid request origin.' }, 403);
}

function cookieOptions(request) {
  return {
    httpOnly: true,
    secure: Boolean(process.env.VERCEL) || new URL(request.url).protocol === 'https:',
    sameSite: 'lax',
    path: '/',
  };
}

async function currentTokenHash() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && /^[a-f\d]{64}$/.test(token) ? digest(token) : null;
}

export async function startSession(request, account) {
  const old = await currentTokenHash();
  const token = randomBytes(32).toString('hex');
  await insertSession(digest(token), account.email, Date.now() + SESSION_SECONDS * 1000);
  if (old) await removeSession(old);
  (await cookies()).set(COOKIE, token, { ...cookieOptions(request), maxAge: SESSION_SECONDS });
}

export async function endSession(request) {
  const hash = await currentTokenHash();
  if (hash) await removeSession(hash);
  (await cookies()).set(COOKIE, '', { ...cookieOptions(request), maxAge: 0 });
}

export async function currentSession() {
  const tokenHash = await currentTokenHash();
  if (!tokenHash) return null;
  const session = await readSession(tokenHash, Date.now());
  return session ? { ...session, tokenHash } : null;
}

export async function authorizePortal(request, roles, requirePin = true) {
  const originError = request.method === 'GET' ? null : sameOriginError(request);
  if (originError) return { response: originError };
  const session = await currentSession();
  if (!session) return { response: json({ error: 'Sign in to continue.' }, 401) };
  if (!roles.includes(session.role)) return { response: json({ error: 'This account does not have access to this portal.' }, 403) };
  if (requirePin && (Number(session.portal_until) <= Date.now() || session.portal_version !== session.role_version)) {
    return { response: json({ error: 'Unlock the portal with its PIN to continue.' }, 403) };
  }
  return { session };
}
