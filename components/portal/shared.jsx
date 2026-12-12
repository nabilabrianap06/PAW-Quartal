'use client';
import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import Icon from '../Icon';
import { Alert, Chip, IconTile, Logo } from '../ui';
import { MOSQUE } from '@/lib/data';
import { ROLES, ROLE_HOME, clearSession, getAccountRole, notifySessionChange } from '@/lib/session';
import { useSession } from '@/lib/useSession';
import { PIN_ATTEMPTS, formatRemainingLockout } from '@/lib/pin-lockout';

export function TopBar({ title, dark, onExit, locationName = MOSQUE }) {
  return (
    <header className={`mtop ${dark ? 'mtop--dark' : ''}`}>
      <div className="row gap-10">
        <Logo markOnly size={30} onDark={dark} />
        <div className="stack-0">
          <strong className="small">{title}</strong>
          <span className="caption mtop__sub">{locationName}</span>
        </div>
      </div>
      <button className="mtop__exit" onClick={onExit}><Icon name="logout" size={16} />Exit</button>
    </header>
  );
}

export function PortalRoleGate({ requiredRole, portalName, children }) {
  const session = useSession();
  if (session === undefined) {
    return (
      <div className="phone phone--pin">
        <div className="pin">
          <p className="small muted">Checking account access…</p>
        </div>
      </div>
    );
  }

  const requiredLabel = ROLES[requiredRole] || requiredRole;

  if (!session) {
    return (
      <div className="phone phone--pin">
        <Chip tone="primary" icon="shield" large>{portalName}</Chip>
        <div className="pin">
          <IconTile icon="lock" size={56} tone="danger" />
          <div className="stack-6 center">
            <h1 className="h2">Staff sign-in required</h1>
            <p className="small muted">
              You must log in with an authorized <strong>{requiredLabel}</strong> account before entering the portal PIN.
            </p>
          </div>
          <Alert tone="info" title="Restricted portal">
            Regular donor accounts can only monitor their qurban animals and cannot access committee, inspector, or admin PIN screens.
          </Alert>
        </div>
        <div className="stack-10 w-full">
          <Link href="/login" className="btn btn--primary btn--lg btn--block">Log in with authorized account</Link>
          <Link href="/" className="btn btn--ghost btn--block">Back to home</Link>
        </div>
      </div>
    );
  }

  if (session.role !== requiredRole) {
    const currentRole = getAccountRole(session);
    const currentLabel = ROLES[currentRole] || 'Donor';
    const fallbackRoute = ROLE_HOME[currentRole] || '/dashboard';
    const fallbackText = currentRole === 'donor' ? 'Go to My Animals' : `Go to ${currentLabel} Portal`;

    return (
      <div className="phone phone--pin">
        <Chip tone="danger" icon="shield" large>{portalName}</Chip>
        <div className="pin">
          <IconTile icon="lock" size={56} tone="danger" />
          <div className="stack-6 center">
            <h1 className="h2">Access denied</h1>
            <p className="small muted">
              Signed in as <strong>{session.name}</strong> ({currentLabel}). This area requires an <strong>{requiredLabel}</strong> account.
            </p>
          </div>
          <Alert tone="danger" title="Role mismatch">
            Your current account is not tagged as {requiredLabel}. Switch to an authorized account to unlock the PIN keypad.
          </Alert>
        </div>
        <div className="stack-10 w-full">
          <Link href={fallbackRoute} className="btn btn--primary btn--lg btn--block">{fallbackText}</Link>
          <button
            type="button"
            className="btn btn--secondary btn--lg btn--block"
            onClick={async () => {
              if (await clearSession()) window.location.href = '/login';
              else window.alert('Could not sign out. Try again.');
            }}
          >
            Switch account
          </button>
        </div>
      </div>
    );
  }

  return <Fragment key={session.email}>{typeof children === 'function' ? children(session) : children}</Fragment>;
}

export async function lockPortal(endpoint = '/api/demo-pin') {
  try {
    const response = await fetch(endpoint, { method: 'DELETE' });
    if (response.ok) return true;
    if (response.status === 401 || response.status === 403) {
      notifySessionChange();
      return true;
    }
  } catch {}
  window.alert('Could not lock this portal. Try again.');
  return false;
}

export function PinScreen({
  portal,
  onSuccess,
  locationName = MOSQUE,
  endpoint = '/api/demo-pin',
  heading = 'Enter committee PIN',
  description = 'Use your 6-digit PIN',
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState(PIN_ATTEMPTS);
  const [remainingMs, setRemainingMs] = useState(0);
  const locked = remainingMs > 0;

  function applyStatus(status) {
    if (typeof status.remainingAttempts === 'number') setAttempts(status.remainingAttempts);
    if (typeof status.remainingMs === 'number') setRemainingMs(status.remainingMs);
  }

  useEffect(() => {
    const controller = new AbortController();
    async function loadStatus() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' });
        if (response.ok) applyStatus(await response.json());
        else if (response.status === 401 || response.status === 403) notifySessionChange();
      } catch {
        if (!controller.signal.aborted) setError('Could not load PIN status.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadStatus();
    return () => controller.abort();
  }, [endpoint]);

  useEffect(() => {
    if (!locked) return;
    const deadline = Date.now() + remainingMs;
    const timer = setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
      if (!left) {
        setAttempts(PIN_ATTEMPTS);
        setError('');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [locked]); // Only start a new timer when a lock begins.

  async function submit(pin) {
    setChecking(true);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (response.ok) {
        onSuccess();
        return;
      }
      const status = await response.json();
      applyStatus(status);
      setError(status.error || 'Could not check the PIN. Try again.');
      if (response.status === 401 || (response.status === 403 && status.remainingAttempts === undefined)) {
        notifySessionChange();
      }
    } catch {
      setError('Could not check the PIN. Try again.');
    } finally {
      setValue('');
      setChecking(false);
    }
  }

  function press(digit) {
    if (locked || checking || loading || value.length >= 6) return;
    const next = value + digit;
    setError('');
    setValue(next);
    if (next.length === 6) submit(next);
  }

  function back() {
    if (locked || checking || loading) return;
    setError('');
    setValue(value.slice(0, -1));
  }

  useEffect(() => {
    function onKey(event) {
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === 'Backspace') back();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];
  const lockedMessage = locked
    ? `PIN locked for ${formatRemainingLockout(remainingMs)} after 4 failed attempts.`
    : '';

  return (
    <div className="phone phone--pin">
      <Chip tone="primary" icon="shield" large>{portal}</Chip>
      <div className="pin">
        <IconTile icon="lock" size={56} tone={locked || error ? 'danger' : 'primary'} />
        <div className="stack-6 center">
          <h1 className="h2">{locked ? 'PIN temporarily locked' : heading}</h1>
          <p className="small muted">

            {locked
              ? 'Maximum PIN retries reached.'
              : `${description} (${attempts} of 4 attempts remaining).`}
          </p>
        </div>
        <div className={`pin__boxes ${locked || error ? 'is-error' : ''}`} aria-label={`${value.length} of 6 digits entered`}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`pin__box ${i === value.length && !error && !locked ? 'is-focus' : ''}`}>{i < value.length && <i />}</span>
          ))}
        </div>
        {locked
          ? <Chip tone="danger" icon="alert" large>{lockedMessage}</Chip>
          : error
            ? <Chip tone="danger" icon="alert" large>{error}</Chip>
            : <span className="caption subtle">PIN is checked automatically after 6 digits</span>}
      </div>
      <div className="keypad">
        {keys.map((k, i) => k === '' ? <span key={i} /> : (
          <button
            key={i}
            className="keypad__key"
            disabled={locked || checking || loading}
            onClick={() => (k === 'back' ? back() : press(k))}
            aria-label={k === 'back' ? 'Delete' : k}
          >
            {k === 'back' ? <Icon name="backspace" size={22} /> : k}
          </button>
        ))}
      </div>
      <div className="stack-8 w-full center">
        <Link href="/dashboard" className="btn btn--ghost btn--block">
          <Icon name="arrowLeft" size={18} />Back to dashboard
        </Link>
        <span className="caption subtle center">Protected access · {locationName}</span>
      </div>
    </div>
  );
}
