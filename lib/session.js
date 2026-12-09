// Demo-only client "auth" stored in localStorage. Replace with real API routes
// (Google Sheets account tab + hashed passwords + OTP) when wiring the backend.
import { DEMO_ACCOUNT } from './data';

const K_ACCOUNTS = 'quartal.accounts';
const K_SESSION = 'quartal.session';
const K_FOLLOWS = 'quartal.follows';
const EVT = 'quartal:session';

export const ROLES = {
  donor: 'Donor',
  panit: 'Field Committee',
  acara: 'Event Committee',
  inspector: 'Halal Inspector',
  admin: 'Administrator',
};

export const ROLE_HOME = {
  donor: '/dashboard',
  panit: '/panit',
  acara: '/acara',
  inspector: '/halal/inspeksi',
  admin: '/admin',
};

const SEEDED_ACCOUNTS = [
  {
    name: DEMO_ACCOUNT.name,
    email: DEMO_ACCOUNT.email,
    password: DEMO_ACCOUNT.password,
    verified: true,
    role: 'donor',
  },
  {
    name: 'Fikri Maulana',
    email: 'inspector@quartal.id',
    password: 'quartal123',
    verified: true,
    role: 'inspector',
  },
  {
    name: 'Panitia Lapangan',
    email: 'panit@quartal.id',
    password: 'quartal123',
    verified: true,
    role: 'panit',
  },
  {
    name: 'Panitia Acara',
    email: 'acara@quartal.id',
    password: 'quartal123',
    verified: true,
    role: 'acara',
  },
  {
    name: 'System Admin',
    email: 'admin@quartal.id',
    password: 'quartal123',
    verified: true,
    role: 'admin',
  },
];

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  try { window.dispatchEvent(new Event(EVT)); } catch {}
}

export function getAccounts() {
  const list = read(K_ACCOUNTS, null);
  if (!list) {
    write(K_ACCOUNTS, SEEDED_ACCOUNTS);
    return SEEDED_ACCOUNTS;
  }

  let changed = false;
  const normalized = list.map(acc => {
    if (!acc.role) {
      changed = true;
      return { ...acc, role: 'donor' };
    }
    return acc;
  });

  for (const seed of SEEDED_ACCOUNTS) {
    const exists = normalized.some(a => a.email.toLowerCase() === seed.email.toLowerCase());
    if (!exists) {
      normalized.push(seed);
      changed = true;
    }
  }

  if (changed) write(K_ACCOUNTS, normalized);
  return normalized;
}

export function findAccount(email) {
  return getAccounts().find(a => a.email.toLowerCase() === email.trim().toLowerCase()) || null;
}

export function saveAccount(acc) {
  const withRole = { role: 'donor', ...acc };
  const list = getAccounts().filter(a => a.email.toLowerCase() !== withRole.email.toLowerCase());
  write(K_ACCOUNTS, [...list, withRole]);
}

export function updateAccountRole(email, role) {
  if (!ROLES[role]) return null;
  const target = findAccount(email);
  if (!target) return null;
  const updated = { ...target, role };
  saveAccount(updated);

  const currentSession = read(K_SESSION, null);
  if (currentSession && currentSession.email?.toLowerCase() === email.trim().toLowerCase()) {
    write(K_SESSION, { ...currentSession, role });
  }
  return updated;
}

export function getAccountRole(accountOrSession) {
  return accountOrSession?.role || 'donor';
}

export function canAccessPortal(session, requiredRole) {
  if (!session) return false;
  return getAccountRole(session) === requiredRole;
}

export function getSession() {
  const s = read(K_SESSION, null);
  if (!s) return null;
  const account = s.email ? findAccount(s.email) : null;
  const role = account?.role || s.role || 'donor';
  return { ...s, role };
}

export function setSession(s) {
  if (!s) {
    write(K_SESSION, null);
    return;
  }
  const account = s.email ? findAccount(s.email) : null;
  const role = s.role || account?.role || 'donor';
  write(K_SESSION, { ...s, role });
}

export function clearSession() { try { localStorage.removeItem(K_SESSION); } catch {} write('quartal.noop', 0); }

export function getFollows(email) {
  const all = read(K_FOLLOWS, {});
  if (all[email]) return all[email];
  return email === DEMO_ACCOUNT.email ? DEMO_ACCOUNT.follows : [];
}
export function setFollow(email, id, on) {
  const all = read(K_FOLLOWS, {});
  const cur = all[email] || (email === DEMO_ACCOUNT.email ? DEMO_ACCOUNT.follows : []);
  all[email] = on ? Array.from(new Set([...cur, id])) : cur.filter(x => x !== id);
  write(K_FOLLOWS, all);
}

export function onSessionChange(cb) {
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', cb); };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function passwordStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) s++;
  if (pw.length >= 12) s++;
  if (/[^a-zA-Z0-9]/.test(pw) || /[A-Z]/.test(pw)) s++;
  return s; // 0–4
}
export function isStrongEnough(pw) { return pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw); }