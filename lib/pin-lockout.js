const MAX_ATTEMPTS = 4;
const LOCKOUT_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours
const STORAGE_PREFIX = "quartal_pin_guard_v1:";

// In-memory store for server-side enforcement across requests
const serverBuckets = new Map();

function normalizeKey(scope = "global", identifier = "anonymous") {
  return `${STORAGE_PREFIX}${scope}:${String(identifier).toLowerCase().trim()}`;
}

function readBucket(key) {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : { attempts: 0, lockedUntil: 0 };
    } catch {
      return { attempts: 0, lockedUntil: 0 };
    }
  }
  return serverBuckets.get(key) || { attempts: 0, lockedUntil: 0 };
}

function writeBucket(key, state) {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
    return;
  }
  serverBuckets.set(key, state);
}

export function getPinLockoutStatus(scope, identifier) {
  const key = normalizeKey(scope, identifier);
  const now = Date.now();
  const state = readBucket(key);

  if (state.lockedUntil && state.lockedUntil > now) {
    return {
      locked: true,
      attempts: state.attempts,
      remainingAttempts: 0,
      lockedUntil: state.lockedUntil,
      remainingMs: state.lockedUntil - now,
    };
  }

  // Reset expired lockout automatically
  if (state.lockedUntil && state.lockedUntil <= now) {
    const reset = { attempts: 0, lockedUntil: 0 };
    writeBucket(key, reset);
    return {
      locked: false,
      attempts: 0,
      remainingAttempts: MAX_ATTEMPTS,
      lockedUntil: 0,
      remainingMs: 0,
    };
  }

  return {
    locked: false,
    attempts: state.attempts || 0,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS - (state.attempts || 0)),
    lockedUntil: 0,
    remainingMs: 0,
  };
}

export function recordFailedPinAttempt(scope, identifier) {
  const key = normalizeKey(scope, identifier);
  const current = getPinLockoutStatus(scope, identifier);

  if (current.locked) {
    return current;
  }

  const nextAttempts = current.attempts + 1;
  const shouldLock = nextAttempts >= MAX_ATTEMPTS;
  const lockedUntil = shouldLock ? Date.now() + LOCKOUT_DURATION_MS : 0;

  writeBucket(key, {
    attempts: nextAttempts,
    lockedUntil,
  });

  return {
    locked: shouldLock,
    attempts: nextAttempts,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS - nextAttempts),
    lockedUntil,
    remainingMs: shouldLock ? LOCKOUT_DURATION_MS : 0,
  };
}

export function resetPinAttempts(scope, identifier) {
  const key = normalizeKey(scope, identifier);
  writeBucket(key, { attempts: 0, lockedUntil: 0 });
}

export function formatRemainingLockout(remainingMs) {
  const totalSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}