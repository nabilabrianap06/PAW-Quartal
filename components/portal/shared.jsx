'use client';
import { useEffect, useState } from 'react';
import Icon from '../Icon';
import { Chip, IconTile, Logo } from '../ui';
import { MOSQUE } from '@/lib/data';

export function TopBar({ title, dark, onExit }) {
  return (
    <header className={`mtop ${dark ? 'mtop--dark' : ''}`}>
      <div className="row gap-10">
        <Logo markOnly size={30} onDark={dark} />
        <div className="stack-0">
          <strong className="small">{title}</strong>
          <span className="caption mtop__sub">{MOSQUE}</span>
        </div>
      </div>
      <button className="mtop__exit" onClick={onExit}><Icon name="logout" size={16} />Exit</button>
    </header>
  );
}

// Shared 6-digit PIN screen (US-07). The PIN is validated against a sheet tab in
// production; here it is checked against the demo PIN.
export function PinScreen({ portal, pin, onSuccess }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (value.length !== 6) return;
    if (value === pin) { const t = setTimeout(() => onSuccess(value), 150); return () => clearTimeout(t); }
    setError(true);
    const t = setTimeout(() => setValue(''), 700);
    return () => clearTimeout(t);
  }, [value, pin, onSuccess]);

  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function press(d) { setError(false); setValue(v => (v.length < 6 ? v + d : v)); }
  function back() { setError(false); setValue(v => v.slice(0, -1)); }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

  return (
    <div className="phone phone--pin">
      <Chip tone="primary" icon="shield" large>{portal}</Chip>
      <div className="pin">
        <IconTile icon="lock" size={56} tone={error ? 'danger' : 'primary'} />
        <div className="stack-6 center">
          <h1 className="h2">Enter committee PIN</h1>
          <p className="small muted">Use the shared 6-digit PIN from your coordinator.</p>
        </div>
        <div className={`pin__boxes ${error ? 'is-error' : ''}`} aria-label={`${value.length} of 6 digits entered`}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`pin__box ${i === value.length && !error ? 'is-focus' : ''}`}>{i < value.length && <i />}</span>
          ))}
        </div>
        {error
          ? <Chip tone="danger" icon="alert" large>Incorrect PIN. Please try again.</Chip>
          : <span className="caption subtle">PIN is checked automatically after 6 digits</span>}
      </div>
      <div className="keypad">
        {keys.map((k, i) => k === '' ? <span key={i} /> : (
          <button key={i} className="keypad__key" onClick={() => (k === 'back' ? back() : press(k))} aria-label={k === 'back' ? 'Delete' : k}>
            {k === 'back' ? <Icon name="backspace" size={22} /> : k}
          </button>
        ))}
      </div>
      <span className="caption subtle center">Protected access · {MOSQUE} · Demo PIN {pin}</span>
    </div>
  );
}
