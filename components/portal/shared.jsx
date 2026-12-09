'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from '../Icon';
import { Alert, Chip, IconTile, Logo } from '../ui';
import { MOSQUE } from '@/lib/data';
import { ROLES, ROLE_HOME, canAccessPortal, clearSession, getAccountRole, getSession, onSessionChange } from '@/lib/session';
import { formatRemainingLockout, getPinLockoutStatus, recordFailedPinAttempt, resetPinAttempts } from '@/lib/pin-lockout';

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
  const [hydrated, setHydrated] = useState(false);
  const [session, setSessionState] = useState(null);

  useEffect(() => {
    setSessionState(getSession());
    setHydrated(true);
    return onSessionChange(() => setSessionState(getSession()));
  }, []);

  if (!hydrated) {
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

  if (!canAccessPortal(session, requiredRole)) {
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
            onClick={() => {
              clearSession();
              window.location.href = '/login';
            }}
          >
            Switch account
          </button>
        </div>
      </div>
    );
  }

  return typeof children === 'function' ? children(session) : children;
}

// Verify the shared demo PIN on the server before opening a restricted portal.
export function PinScreen({
  portal,
  requiredRole,
  onSuccess,
  locationName = MOSQUE,
  endpoint = '/api/demo-pin',
  headerName = 'x-committee-pin',
  heading = 'Enter committee PIN',
  description = 'Use your 6-digit PIN',
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [session, setSessionState] = useState(null);
  const [lockStatus, setLockStatus] = useState({ locked: false, remainingAttempts: 4, remainingMs: 0 });

  const scope = requiredRole || portal;
  const identifier = session?.email || 'device';

  useEffect(() => {
    const current = getSession();
    setSessionState(current);
    setLockStatus(getPinLockoutStatus(scope, current?.email || 'device'));
    return onSessionChange(() => {
      const updated = getSession();
      setSessionState(updated);
      setLockStatus(getPinLockoutStatus(scope, updated?.email || 'device'));
    });
  }, [scope]);

  // Refresh live countdown while locked out
  useEffect(() => {
    if (!lockStatus.locked) return;
    const timer = setInterval(() => {
      setLockStatus(getPinLockoutStatus(scope, identifier));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockStatus.locked, scope, identifier]);

  useEffect(() => {
    if (value.length !== 6 || lockStatus.locked) return;
    const controller = new AbortController();
    let reset;
    setChecking(true);

    function reject(message) {
      setError(message);
      reset = setTimeout(() => {
        setValue('');
        setChecking(false);
      }, 700);
    }

    fetch(endpoint, {
      method: 'POST',
      headers: {
        [headerName]: value,
        'x-portal-scope': scope,
        'x-account-email': identifier,
      },
      signal: controller.signal,
    }).then(response => {
      if (controller.signal.aborted) return;
      if (response.ok) {
        resetPinAttempts(scope, identifier);
        setChecking(false);
        onSuccess(value, session);
      } else if (response.status === 403 || response.status === 429) {
        const nextStatus = recordFailedPinAttempt(scope, identifier);
        setLockStatus(nextStatus);
        if (nextStatus.locked) {
          reject(`Too many wrong attempts (4/4). Locked for ${formatRemainingLockout(nextStatus.remainingMs)}.`);
        } else {
          const word = nextStatus.remainingAttempts === 1 ? 'attempt' : 'attempts';
          reject(`Incorrect PIN. ${nextStatus.remainingAttempts} ${word} left before 2-hour lockout.`);
        }
      } else {
        reject('Could not check the PIN. Try again.');
      }
    }).catch(() => {
      if (!controller.signal.aborted) reject('Could not check the PIN. Try again.');
    });

    return () => { controller.abort(); clearTimeout(reset); };
  }, [value, lockStatus.locked, endpoint, headerName, scope, identifier, onSuccess, session]);

  useEffect(() => {
    const onKey = (e) => {
      if (lockStatus.locked || checking) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function press(d) {
    if (lockStatus.locked || checking) return;
    setError('');
    setValue(v => (v.length < 6 ? v + d : v));
  }
  function back() {
    if (lockStatus.locked || checking) return;
    setError('');
    setValue(v => v.slice(0, -1));
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];
  const lockedMessage = lockStatus.locked
    ? `PIN locked for ${formatRemainingLockout(lockStatus.remainingMs)} after 4 failed attempts.`
    : '';

  return (
    <div className="phone phone--pin">
      <Chip tone="primary" icon="shield" large>{portal}</Chip>
      <div className="pin">
        <IconTile icon="lock" size={56} tone={lockStatus.locked || error ? 'danger' : 'primary'} />
        <div className="stack-6 center">
          <h1 className="h2">{lockStatus.locked ? 'PIN temporarily locked' : heading}</h1>
          <p className="small muted">
            {session ? `Signed in as ${session.name} · ` : ''}
            {lockStatus.locked
              ? 'Maximum PIN retries reached.'
              : `${description} (${lockStatus.remainingAttempts} of 4 attempts remaining).`}
          </p>
        </div>
        <div className={`pin__boxes ${lockStatus.locked || error ? 'is-error' : ''}`} aria-label={`${value.length} of 6 digits entered`}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`pin__box ${i === value.length && !error && !lockStatus.locked ? 'is-focus' : ''}`}>{i < value.length && <i />}</span>
          ))}
        </div>
        {lockStatus.locked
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
            disabled={lockStatus.locked || checking}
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