'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '../Icon';

// Lets anyone type the code printed on a carcass tag, crate or receipt.
// The same page is the target of the QR code on the label.
export default function VerifyBox({ samples = [], rphIds = [] }) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  function go(value) {
    const c = value.trim().toUpperCase().replace(/\s+/g, '');
    if (!c) { setError('Enter the batch code from the label, e.g. ' + (samples[0] || 'SBR-261201-1')); return; }
    if (rphIds.includes(c)) { router.push(`/halal/rph/${c}`); return; }
    if (!/^[A-Z]{3}-\d{6}-\d{1,19}$/.test(c)) { setError('Batch codes look like ABC-YYMMDD-N, for example ' + (samples[0] || 'SBR-261201-1') + '.'); return; }
    router.push(`/halal/batch/${c}`);
  }

  return (
    <form id="verify" className="verify glass" onSubmit={e => { e.preventDefault(); go(code); }}>
      <div className="stack-4">
        <strong>Verify a batch</strong>
        <span className="caption muted">Scan the QR on the label, or type the code printed under it.</span>
      </div>
      <div className="verify__row">
        <label className={`input grow ${error ? 'is-error' : ''}`}>
          <Icon name="tag" size={18} />
          <input value={code} onChange={e => { setCode(e.target.value); setError(''); }} placeholder="e.g. SBR-261201-1" aria-label="Batch code" autoCapitalize="characters" spellCheck={false} />
        </label>
        <button className="btn btn--primary btn--lg" type="submit"><Icon name="shield" size={18} />Verify</button>
      </div>
      {error
        ? <span className="field__hint is-error"><Icon name="alert" size={14} />{error}</span>
        : samples.length > 0 && (
          <span className="verify__samples caption muted">
            Try:
            {samples.map(s => <button key={s} type="button" className="verify__sample" onClick={() => go(s)}>{s}</button>)}
          </span>
        )}
    </form>
  );
}
