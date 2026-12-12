import { DEMO_ACCOUNT } from './data';

const K_FOLLOWS = 'quartal.follows';
const SESSION_EVENT = 'quartal:session';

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

export const DEMO_LOGINS = [
  { label: 'Donor', email: DEMO_ACCOUNT.email, name: DEMO_ACCOUNT.name, role: 'donor' },
  { label: 'Inspector', email: 'inspector@quartal.id', name: 'Fikri Maulana', role: 'inspector' },
  { label: 'Field (Panit)', email: 'panit@quartal.id', name: 'Panitia Lapangan', role: 'panit' },
  { label: 'Event (Acara)', email: 'acara@quartal.id', name: 'Panitia Acara', role: 'acara' },
  { label: 'Admin', email: 'admin@quartal.id', name: 'System Admin', role: 'admin' },
];

export function getAccountRole(account) {
  return account?.role || 'donor';
}

export function notifySessionChange() {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export async function clearSession() {
  try {
    const response = await fetch('/api/session', { method: 'DELETE' });
    if (!response.ok) return false;
    notifySessionChange();
    return true;
  } catch {
    return false;
  }
}

function readFollows() {
  try { return JSON.parse(localStorage.getItem(K_FOLLOWS)) || {}; }
  catch { return {}; }
}

function followList(all, email) {
  const address = email.toLowerCase();
  const key = Object.keys(all).find(value => value.toLowerCase() === address);
  return key ? all[key] : address === DEMO_ACCOUNT.email ? DEMO_ACCOUNT.follows : [];
}

export function getFollows(email) {
  return followList(readFollows(), email);
}

export function setFollow(email, id, on) {
  const all = readFollows();
  const current = followList(all, email);
  const key = Object.keys(all).find(value => value.toLowerCase() === email.toLowerCase()) || email;
  all[key] = on ? Array.from(new Set([...current, id])) : current.filter(value => value !== id);
  try { localStorage.setItem(K_FOLLOWS, JSON.stringify(all)); } catch {}
  notifySessionChange();
}

export function onSessionChange(callback) {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) score++;
  if (pw.length >= 12) score++;
  if (/[^a-zA-Z0-9]/.test(pw) || /[A-Z]/.test(pw)) score++;
  return score;
}
export function isStrongEnough(pw) { return pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw); }
