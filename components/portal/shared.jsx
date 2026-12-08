'use client';
import { useEffect, useState } from 'react';
import Icon from '../Icon';
import { Chip, IconTile, Logo } from '../ui';
import { MOSQUE } from '@/lib/data';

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

// Verify the shared demo PIN on the server before opening a committee portal.
export function PinScreen({ portal, onSuccess, locationName = MOSQUE }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (value.length !== 6) return;
    const controller = new AbortController();
    let reset;
    function reject(message) {
      setError(message);
      reset = setTimeout(() => setValue(''), 700);
    }
    fetch('/api/demo-pin', {
      method: 'POST',
      headers: { 'x-committee-pin': value },
      signal: controller.signal,
    }).then(response => {
      if (controller.signal.aborted) return;
      if (response.ok) onSuccess(value);
      else reject(response.status === 403 ? 'Incorrect PIN. Please try again.' : 'Could not check the PIN. Try again.');
    }).catch(() => {
      if (!controller.signal.aborted) reject('Could not check the PIN. Try again.');
    });
    return () => { controller.abort(); clearTimeout(reset); };
  }, [value, onSuccess]);

  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function press(d) { setError(''); setValue(v => (v.length < 6 ? v + d : v)); }
  function back() { setError(''); setValue(v => v.slice(0, -1)); }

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
          ? <Chip tone="danger" icon="alert" large>{error}</Chip>
          : <span className="caption subtle">PIN is checked automatically after 6 digits</span>}
      </div>
      <div className="keypad">
        {keys.map((k, i) => k === '' ? <span key={i} /> : (
          <button key={i} className="keypad__key" onClick={() => (k === 'back' ? back() : press(k))} aria-label={k === 'back' ? 'Delete' : k}>
            {k === 'back' ? <Icon name="backspace" size={22} /> : k}
          </button>
        ))}
      </div>
      <span className="caption subtle center">Protected access · {locationName}</span>
    </div>
  );
}
