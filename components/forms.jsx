'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';
import { Alert, IconTile } from './ui';
import { DEMO_ACCOUNT } from '@/lib/data';
import {
  EMAIL_RE,
  ROLE_HOME,
  findAccount,
  getAccountRole,
  isStrongEnough,
  passwordStrength,
  saveAccount,
  setSession,
} from '@/lib/session';

export function Field({ label, icon, error, hint, right, ...input }) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <span className={`input ${error ? 'is-error' : ''}`}>
        {icon && <Icon name={icon} size={18} />}
        <input {...input} aria-invalid={!!error} />
        {right}
      </span>
      {(error || hint) && (
        <span className={`field__hint ${error ? 'is-error' : ''}`}>
          {error && <Icon name="alert" size={14} />}{error || hint}
        </span>
      )}
    </label>
  );
}

function PasswordField(props) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      type={show ? 'text' : 'password'}
      icon="lock"
      right={
        <button type="button" className="input__btn" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
          <Icon name="eye" size={18} />
        </button>
      }
    />
  );
}

const PENDING = 'quartal.pendingEmail';

const DEMO_LOGINS = [
  { label: 'Donor', email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password },
  { label: 'Inspector', email: 'inspector@quartal.id', password: 'quartal123' },
  { label: 'Field (Panit)', email: 'panit@quartal.id', password: 'quartal123' },
  { label: 'Event (Acara)', email: 'acara@quartal.id', password: 'quartal123' },
  { label: 'Admin', email: 'admin@quartal.id', password: 'quartal123' },
];

// ---------------- Register (US-04) ----------------
export function RegisterForm() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState({});
  const [alert, setAlert] = useState(null);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));
  const strength = passwordStrength(f.password);
  const strengthLabel = ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong'][strength];

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = 'Please enter your full name.';
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!isStrongEnough(f.password)) er.password = 'Password must be at least 8 characters and include a number.';
    setErr(er);
    if (Object.keys(er).length) return;
    if (findAccount(f.email)) {
      setAlert({ tone: 'danger', title: 'This email is already registered.', body: 'Try logging in instead.', action: <Link className="alert__action" href="/login">Log in</Link> });
      return;
    }
    saveAccount({ name: f.name.trim(), email: f.email.trim(), password: f.password, verified: false, role: 'donor' });
    try { sessionStorage.setItem(PENDING, f.email.trim()); } catch {}
    router.push('/verify-email');
  }

  return (
    <form onSubmit={submit} noValidate className="stack-24">
      <div className="stack-8">
        <h1 className="h1">Create your account</h1>
        <p className="muted">Register to follow your qurban animals and receive stage updates.</p>
      </div>
      {alert && <Alert tone={alert.tone} title={alert.title} action={alert.action}>{alert.body}</Alert>}
      <div className="stack-16">
        <Field label="Full name" icon="user" placeholder="e.g. Ahmad Fauzi" value={f.name} onChange={set('name')} error={err.name} autoComplete="name" />
        <Field label="Email" icon="mail" type="email" placeholder="name@example.com" value={f.email} onChange={set('email')} error={err.email} autoComplete="email" />
        <div className="stack-8">
          <PasswordField label="Password" placeholder="••••••••" value={f.password} onChange={set('password')} error={err.password} autoComplete="new-password" />
          <div className="strength" aria-hidden="true">
            {[0, 1, 2, 3].map(i => <span key={i} className={i < strength ? `is-on s${strength}` : ''} />)}
          </div>
          <span className="caption muted">{f.password ? strengthLabel + ' · ' : ''}min. 8 characters with letters and numbers</span>
        </div>
      </div>
      <button className="btn btn--primary btn--lg btn--block" type="submit">Create account</button>
      <span className="meta"><Icon name="mail" size={16} />We’ll email you a 6-digit code to verify your account.</span>
      <p className="center small muted">Already have an account? <Link className="link" href="/login">Log in</Link></p>
    </form>
  );
}

// ---------------- Verify email (US-05) ----------------
export function VerifyForm() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_ACCOUNT.email);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [left, setLeft] = useState(600);
  const [alert, setAlert] = useState(null);
  const refs = useRef([]);

  useEffect(() => {
    try { const p = sessionStorage.getItem(PENDING); if (p) setEmail(p); } catch {}
    const id = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  function onDigit(i, v) {
    const d = v.replace(/\D/g, '');
    if (d.length > 1) { // pasted code
      const arr = d.slice(0, 6).split('');
      setCode(c => c.map((_, k) => arr[k] || ''));
      refs.current[Math.min(arr.length, 5)]?.focus();
      return;
    }
    setCode(c => c.map((x, k) => (k === i ? d : x)));
    if (d && i < 5) refs.current[i + 1]?.focus();
  }
  function onKey(i, e) {
    if (e.key === 'Backspace' && !code[i] && i > 0) refs.current[i - 1]?.focus();
  }

  function submit(e) {
    e.preventDefault();
    if (left === 0) { setAlert({ tone: 'danger', title: 'This code has expired.', body: 'Codes are valid for 10 minutes. Request a new one.' }); return; }
    if (code.join('').length < 6) { setAlert({ tone: 'danger', title: 'Enter all 6 digits.', body: 'Check the code in your inbox.' }); return; }
    const acc = findAccount(email);
    const role = getAccountRole(acc);
    if (acc) {
      saveAccount({ ...acc, verified: true, role });
      setSession({ name: acc.name, email: acc.email, verified: true, role });
    } else {
      setSession({ name: DEMO_ACCOUNT.name, email: DEMO_ACCOUNT.email, verified: true, role: 'donor' });
    }
    setAlert({ tone: 'success', title: 'Email verified!', body: 'Your account is active. Redirecting…' });
    setTimeout(() => router.push(ROLE_HOME[role] || '/dashboard'), 900);
  }

  function resend() {
    setLeft(600);
    setCode(['', '', '', '', '', '']);
    setAlert({ tone: 'info', title: 'New code sent.', body: `We sent a fresh 6-digit code to ${email}.` });
    refs.current[0]?.focus();
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');

  return (
    <form onSubmit={submit} noValidate className="stack-24">
      <IconTile icon="mail" size={56} />
      <div className="stack-8">
        <h1 className="h1">Verify your email</h1>
        <p className="muted">Enter the 6-digit code we sent to <span className="text-strong">{email}</span></p>
      </div>
      <div className="otp" role="group" aria-label="Verification code">
        {code.map((d, i) => (
          <input
            key={i}
            ref={el => { refs.current[i] = el; }}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            value={d}
            onChange={e => onDigit(i, e.target.value)}
            onKeyDown={e => onKey(i, e)}
            aria-label={`Digit ${i + 1}`}
          />
        ))}
      </div>
      {alert && <Alert tone={alert.tone} title={alert.title}>{alert.body}</Alert>}
      <button className="btn btn--primary btn--lg btn--block" type="submit">Verify email</button>
      <div className="stack-8">
        <span className="meta"><Icon name="clock" size={16} />{left ? `Code expires in ${mm}:${ss}` : 'Code expired'}</span>
        <span className="small muted">Didn’t get the code? <button type="button" className="link" onClick={resend}>Resend code</button></span>
      </div>
      <Alert tone="info" title="Prefer a link?">You can also verify by clicking the link in the same email.</Alert>
    </form>
  );
}

// ---------------- Login (US-06) ----------------
export function LoginForm() {
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState({});
  const [alert, setAlert] = useState(null);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!f.password) er.password = 'Enter your password.';
    setErr(er);
    if (Object.keys(er).length) return;
    const acc = findAccount(f.email);
    if (!acc || acc.password !== f.password) {
      setAlert({ tone: 'danger', title: 'Incorrect email or password.', body: 'Check your details and try again.' });
      return;
    }
    if (!acc.verified) {
      try { sessionStorage.setItem(PENDING, acc.email); } catch {}
      setAlert({ tone: 'warning', title: 'Your email isn’t verified yet.', body: 'Verify your account before logging in.', action: <Link className="alert__action" href="/verify-email">Verify now</Link> });
      return;
    }
    const role = getAccountRole(acc);
    setSession({ name: acc.name, email: acc.email, verified: true, role });
    const next = new URLSearchParams(window.location.search).get('next');
    const destination = next && next.startsWith('/') ? next : (ROLE_HOME[role] || '/dashboard');
    router.push(destination);
  }

  return (
    <form onSubmit={submit} noValidate className="stack-24">
      <div className="stack-8">
        <h1 className="h1">Log in</h1>
        <p className="muted">Log in to track your qurban animals or access your assigned portal.</p>
      </div>
      {alert && <Alert tone={alert.tone} title={alert.title} action={alert.action}>{alert.body}</Alert>}
      <div className="stack-16">
        <Field label="Email" icon="mail" type="email" placeholder="name@example.com" value={f.email} onChange={set('email')} error={err.email} autoComplete="email" />
        <PasswordField label="Password" placeholder="••••••••" value={f.password} onChange={set('password')} error={err.password} autoComplete="current-password" />
      </div>
      <button className="btn btn--primary btn--lg btn--block" type="submit">Log in</button>
      <p className="center small muted">Don’t have an account? <Link className="link" href="/register">Register</Link></p>
      <div className="demo-note stack-8">
        <div className="row gap-8">
          <Icon name="info" size={16} />
          <span>Quick-fill demo role accounts (password: <b>quartal123</b>):</span>
        </div>
        <div className="chips-select">
          {DEMO_LOGINS.map(demo => (
            <button
              key={demo.email}
              type="button"
              className="stage-opt"
              onClick={() => {
                setErr({});
                setAlert(null);
                setF({ email: demo.email, password: demo.password });
              }}
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}