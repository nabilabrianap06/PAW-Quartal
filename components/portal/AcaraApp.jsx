'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import { Chip } from '../ui';
import { PinScreen, PortalRoleGate, TopBar, lockPortal } from './shared';
import { demoCouponsFor } from '@/lib/data';
import { notifySessionChange } from '@/lib/session';
import { fmtDayTimeWIB, fmtTimeWIB, fmtWeekWIB } from '@/lib/week';

const OUTCOMES = {
  redeemed: { title: 'Coupon valid', message: 'Meal redeemed and recorded.', label: 'Redeemed', icon: 'check' },
  used: { title: 'Already used this week', message: 'This coupon has already been redeemed this week.', label: 'Already used', icon: 'x' },
  unknown: { title: 'Coupon not registered', message: 'Check the code or ask the coordinator to verify the coupon.', label: 'Not registered', icon: 'x' },
  error: { title: 'Could not verify coupon', message: 'Check the connection and scan or enter the coupon again.', label: 'Try again', icon: 'alert' },
};

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.12); o.stop(ctx.currentTime + i * 0.12 + 0.4);
    });
  } catch {}
}

export default function AcaraApp({ location }) {
  return (
    <PortalRoleGate requiredRole="acara" portalName="Event & Consumption Scanner">
      <AcaraWorkflow location={location} />
    </PortalRoleGate>
  );
}

function AcaraWorkflow({ location }) {
  const [step, setStep] = useState('pin');
  const [recent, setRecent] = useState([]);
  const [result, setResult] = useState(null);
  const checking = useRef(false);
  const unlock = useCallback(() => setStep('scan'), []);
  const next = useCallback(() => setStep('scan'), []);

  const handleCode = useCallback(async (raw) => {
    const id = raw.trim().toUpperCase();
    if (!id || checking.current) return;
    checking.current = true;
    setStep('checking');
    try {
      const response = await fetch('/api/coupons/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, location: location.id }),
      });
      if (response.status === 401 || response.status === 403) {
        notifySessionChange();
        setStep('pin');
        return;
      }
      if (!response.ok) throw new Error('Could not check coupon');
      const outcome = await response.json();
      if (outcome.status === 'redeemed') chime();
      setResult(outcome);
      setRecent(previous => [{ ...outcome, checkedAt: Date.now() }, ...previous].slice(0, 5));
      setStep('result');
    } catch {
      setResult({ status: 'error', id });
      setStep('result');
    } finally {
      checking.current = false;
    }
  }, [location.id]);

  if (step === 'pin') return <PinScreen portal="Event & Consumption Scanner" locationName={location.name} onSuccess={unlock} />;
  if (step === 'checking') return <div className="phone"><div className="phone__body center-x"><p role="status">Checking coupon…</p></div></div>;
  if (step === 'result') return <ResultScreen result={result} onNext={next} />;
  return <ScannerScreen location={location} recent={recent} onCode={handleCode} onExit={async () => {
    if (await lockPortal()) setStep('pin');
  }} />;
}

function ScannerScreen({ location, recent, onCode, onExit }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('starting'); // starting | live | manual
  const [manual, setManual] = useState('');

  useEffect(() => {
    let stream, timer, cancelled = false;
    async function start() {
      try {
        if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'ean_13', 'code_39'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        setStatus('live');
        // continuous scanning, no capture button (US-11)
        timer = setInterval(async () => {
          try {
            const codes = await detector.detect(videoRef.current);
            if (!cancelled && codes[0]?.rawValue) { clearInterval(timer); onCode(codes[0].rawValue); }
          } catch {}
        }, 400);
      } catch {
        if (!cancelled) setStatus('manual');
      }
    }
    start();
    return () => { cancelled = true; clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); };
  }, [onCode]);

  return (
    <div className="phone phone--dark scanner">
      <TopBar title="Coupon Scanner" locationName={location.name} dark onExit={onExit} />
      <div className="scanner__view">
        <video ref={videoRef} playsInline muted className={status === 'live' ? '' : 'is-hidden'} />
        <div className="scanner__overlay">
          <div className="scanframe"><Icon name="qr" size={72} /></div>
          <strong className="small">Point the camera at a coupon QR code</strong>
          <Chip tone="dark" dot>{status === 'live' ? 'Scanning continuously…' : status === 'starting' ? 'Starting camera…' : 'Camera scanning unavailable'}</Chip>
        </div>
      </div>
      <div className="sheet stack-6">
        <form className="manual" onSubmit={e => { e.preventDefault(); onCode(manual); }}>
          <label className="input">
            <Icon name="qr" size={18} />
            <input aria-label="Coupon ID" placeholder="Type coupon ID" value={manual} onChange={e => setManual(e.target.value)} maxLength={100} />
          </label>
          <button className="btn btn--primary" type="submit" disabled={!manual.trim()}>Check</button>
        </form>
        <p className="caption muted">Demo codes · {demoCouponsFor(location).join(', ')}</p>
        <div className="row row--between sheet__head">
          <h2 className="h3">Recent scans</h2>
          <Chip icon="calendar">Week {fmtWeekWIB()}</Chip>
        </div>
        {recent.length === 0 && <p className="small muted">No scans yet this session.</p>}
        {recent.map((entry, i) => (
          <div key={i} className="scanrow">
            <span className={`tile tile--round tile--${entry.status === 'redeemed' ? 'success' : 'danger'}`} style={{ width: 32, height: 32 }}><Icon name={OUTCOMES[entry.status].icon} size={16} /></span>
            <div className="stack-2 grow"><strong className="small">{entry.id}</strong><span className="caption muted">{fmtTimeWIB(new Date(entry.checkedAt))} WIB</span></div>
            <Chip tone={entry.status === 'redeemed' ? 'success' : 'danger'}>{OUTCOMES[entry.status].label}</Chip>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultScreen({ result, onNext }) {
  const [left, setLeft] = useState(3);
  const retry = result.status === 'error';
  useEffect(() => {
    if (retry) return;
    if (left <= 0) { onNext(); return; }
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, onNext, retry]);

  const ok = result.status === 'redeemed';
  const outcome = OUTCOMES[result.status];
  return (
    <div className={`phone result result--${ok ? 'ok' : 'bad'}`}>
      <div className="phone__body stack-24 center-x">
        <span className="result__icon"><Icon name={outcome.icon} size={52} /></span>
        <div className="stack-8 center" role="status">
          <h1 className="h1">{outcome.title}</h1>
          <p>{outcome.message}</p>
        </div>
        <dl className="card result__card dl">
          <div><dt>Coupon ID</dt><dd>{result.id}</dd></div>
          {result.at !== undefined && <div><dt>{ok ? 'Redeemed at' : 'First redeemed'}</dt><dd>{fmtDayTimeWIB(new Date(result.at))}</dd></div>}
          <div><dt>Week (Mon–Sun, WIB)</dt><dd>{fmtWeekWIB()}</dd></div>
        </dl>
        <span className="spacer" />
        <div className="stack-10 w-full center">
          <button className="btn btn--light btn--lg btn--block" onClick={onNext}><Icon name="scan" size={20} />{retry ? 'Try again' : 'Scan next coupon'}</button>
          {!retry && <span className="caption">Scanner resumes automatically in {left}s</span>}
        </div>
      </div>
    </div>
  );
}
