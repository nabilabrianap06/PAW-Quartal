'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';
import { Alert, IconTile } from './ui';
import { DEMO_ACCOUNT } from '@/lib/data';
import { DEMO_LOGINS, EMAIL_RE, ROLE_HOME, isStrongEnough, notifySessionChange, passwordStrength } from '@/lib/session';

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

// ---------------- Register (US-04) ----------------
export function RegisterForm() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));
  const strength = passwordStrength(f.password);
  const strengthLabel = ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong'][strength];

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (!f.name.trim()) er.name = 'Please enter your full name.';
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!isStrongEnough(f.password)) er.password = 'Password must be at least 8 characters and include a number.';
    setErr(er);
    if (Object.keys(er).length) return;
    setAlert(null);
    setBusy(true);
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      notifySessionChange();
      router.push('/dashboard');
    } catch (error) {
      setAlert({ tone: 'danger', title: error.message || 'Could not register. Try again.' });
    } finally {
      setBusy(false);
    }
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
      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>Create account</button>
      <p className="center small muted">Already have an account? <Link className="link" href="/login">Log in</Link></p>
    </form>
  );
}

// ---------------- Login (US-06) ----------------
export function LoginForm({ showDemoLogins }) {
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!f.password) er.password = 'Enter your password.';
    setErr(er);
    if (Object.keys(er).length) return;
    setAlert(null);
    setBusy(true);
    try {
      const response = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      notifySessionChange();
      const next = new URLSearchParams(window.location.search).get('next');
      const fromPage = next?.startsWith('/') && URL.parse(next, window.location.origin);
      const destination = fromPage && fromPage.origin === window.location.origin
        ? fromPage.pathname + fromPage.search + fromPage.hash
        : ROLE_HOME[result.account.role];
      router.push(destination);
    } catch (error) {
      setAlert({ tone: 'danger', title: error.message || 'Could not sign in. Try again.' });
    } finally {
      setBusy(false);
    }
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
      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>Log in</button>
      <p className="center small muted">Don’t have an account? <Link className="link" href="/register">Register</Link></p>
      {showDemoLogins && <div className="demo-note stack-8">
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
                setF({ email: demo.email, password: DEMO_ACCOUNT.password });
              }}
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>}
    </form>
  );
}
