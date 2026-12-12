'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../Icon';
import { Alert, Chip, IconTile } from '../ui';
import { PinScreen, PortalRoleGate, TopBar, lockPortal } from './shared';
import { ResultMark } from '../halal/parts';
import { CHECKPOINTS, SEVERITY, VERDICTS, julehaValid, nowWIB, verdictOf } from '@/lib/halal-data';
import { notifySessionChange } from '@/lib/session';

// Halal inspector portal (mobile-first, one control point per screen so it
// can be used with gloves on the slaughter floor).
export default function InspectorApp({ rphs, recentInspections }) {
  return (
    <PortalRoleGate requiredRole="inspector" portalName="Halal Inspector Portal">
      {(session) => (
        <InspectorWorkflow
          rphs={rphs}
          recentInspections={recentInspections}
          inspectorName={session.name}
        />
      )}
    </PortalRoleGate>
  );
}

function InspectorWorkflow({ rphs: sites, recentInspections, inspectorName }) {
  const rphs = useMemo(
    () => sites.filter(site => !site.suspended && site.inspectors.includes(inspectorName)),
    [sites, inspectorName],
  );
  const [step, setStep] = useState('pin');
  const [resumeStep, setResumeStep] = useState('setup');
  const [requestId, setRequestId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState(recentInspections);
  const [rphId, setRphId] = useState(rphs[0]?.id);
  const [slId, setSlId] = useState(null);
  const [species, setSpecies] = useState(null);
  const [heads, setHeads] = useState(10);
  const [answers, setAnswers] = useState({}); // id -> { result, note, photos }
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState(null);

  const rph = rphs.find(r => r.id === rphId);
  const sl = rph?.slaughterers.find(s => s.id === slId);

  // Pre-select a slaughterhouse from /halal/inspeksi?rph=RPH-01
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('rph');
    if (want && rphs.some(r => r.id === want && !r.suspended)) setRphId(want);
  }, [rphs]);

  // Reset dependent choices when the slaughterhouse changes.
  useEffect(() => {
    if (!rph) return;
    setSlId(rph.slaughterers.find(julehaValid)?.id || rph.slaughterers[0].id);
    setSpecies(rph.species[0]);
    setHeads(rph.kind === 'poultry' ? 1000 : 10);
  }, [rph]);

  const unlock = useCallback(() => setStep(resumeStep), [resumeStep]);
  async function exit() {
    if (!await lockPortal()) return;
    setResumeStep('setup');
    setStep('pin');
    setAnswers({});
    setIndex(0);
    setError('');
  }

  function start() {
    // Prefill what the system already knows; the inspector still confirms each point.
    const pre = {};
    if (!rph.stunning) pre.stunning = { result: 'na', note: 'No stunning used at this site.', auto: true };
    if (sl && !julehaValid(sl)) pre.slaughterer = { result: 'fail', note: `Juleha certificate ${sl.juleha} has expired.`, auto: true };
    setAnswers(pre);
    setIndex(0);
    setRequestId(crypto.randomUUID());
    setError('');
    setStep('check');
  }

  async function submit() {
    if (busy) return;
    setError('');
    const body = new FormData();
    const results = Object.fromEntries(CHECKPOINTS.map(c => [c.id, answers[c.id]?.result]));
    const failed = CHECKPOINTS.filter(c => results[c.id] === 'fail');
    const notes = Object.fromEntries(failed.map(c => [c.id, answers[c.id].note]));
    const photos = failed.flatMap(c => answers[c.id].photos || []);
    if (photos.length > 10 || photos.reduce((size, file) => size + file.size, 0) > 3.5 * 1024 * 1024) {
      setError('Use up to 10 photos and 3.5 MB of evidence per inspection.');
      return;
    }
    body.set('inspection', JSON.stringify({
      id: requestId,
      rphId,
      species,
      heads: Number(heads),
      slaughtererId: slId,
      results,
      notes,
    }));
    for (const photo of photos) body.append('photo', photo);
    setBusy(true);
    try {
      const response = await fetch('/api/halal/inspections', {
        method: 'POST', body,
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        notifySessionChange();
        setResumeStep('review');
        setStep('pin');
        return;
      }
      if (!response.ok || !result?.batch) throw new Error(result?.error || 'Could not save the inspection. Try again.');
      setSaved(result);
      setRecent(list => [result.batch, ...list.filter(item => item.code !== result.batch.code)].slice(0, 3));
      setStep('done');
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  if (step === 'pin') return <PinScreen portal="Halal Inspector Portal" onSuccess={unlock} />;

  if (!rph) return (
    <div className="phone">
      <TopBar title="Halal Inspector Portal" onExit={exit} />
      <div className="phone__body">
        <Alert tone="warning" title="No active site assignments">
          Ask the coordinator to confirm your name on the slaughterhouse inspector roster.
        </Alert>
      </div>
    </div>
  );

  if (step === 'setup') return (
    <SetupStep rphs={rphs} rph={rph} setRphId={setRphId} slId={slId} setSlId={setSlId}
      species={species} setSpecies={setSpecies} heads={heads} setHeads={setHeads}
      inspectorName={inspectorName} recent={recent} onStart={start} onExit={exit} />
  );

  if (step === 'check') return (
    <CheckStep rph={rph} index={index} answers={answers} expiredSlaughterer={sl && !julehaValid(sl)}
      setAnswer={(id, a) => setAnswers(x => ({ ...x, [id]: { ...x[id], ...a, auto: false } }))}
      onBack={() => (index === 0 ? setStep('setup') : setIndex(i => i - 1))}
      onNext={() => (index === CHECKPOINTS.length - 1 ? setStep('review') : setIndex(i => i + 1))}
      onExit={exit} />
  );

  if (step === 'review') return (
    <ReviewStep rph={rph} sl={sl} species={species} heads={heads} inspectorName={inspectorName} answers={answers}
      onEdit={(i) => { setIndex(i); setStep('check'); }} onSubmit={submit} onExit={exit} busy={busy} error={error} />
  );

  return (
    <DoneStep batch={saved.batch} qr={saved.qr} rph={rph} onExit={exit}
      onAnother={() => { setAnswers({}); setIndex(0); setSaved(null); setStep('setup'); }} />
  );
}

// ---------------- 1 · batch setup ----------------
function SetupStep({ rphs, rph, setRphId, slId, setSlId, species, setSpecies, heads, setHeads, inspectorName, recent, onStart, onExit }) {
  const sl = rph.slaughterers.find(s => s.id === slId);
  const now = nowWIB();

  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-18">
        <div className="stack-4">
          <h1 className="h2">New batch inspection</h1>
          <p className="small muted">Today · {now.time} WIB. Choose the site, slaughterer and batch size.</p>
        </div>

        <div className="stack-8">
          <strong className="small">Slaughterhouse</strong>
          {rphs.map(r => (
            <button key={r.id} className={`opt ${r.id === rph.id ? 'is-selected' : ''}`} onClick={() => setRphId(r.id)} disabled={!!r.suspended}>
              <IconTile icon={r.kind === 'poultry' ? 'feather' : 'building'} size={40} tone={r.suspended ? 'danger' : 'primary'} />
              <span className="opt__text">
                <strong>{r.name}</strong>
                <span className="caption muted">{r.city} · {r.suspended ? 'Suspended — no slaughter allowed' : r.certInfo.label}</span>
              </span>
              <span className="radio" />
            </button>
          ))}
        </div>

        <div className="stack-8">
          <strong className="small">Slaughterer on duty</strong>
          {rph.slaughterers.map(s => (
            <button key={s.id} className={`opt ${s.id === slId ? 'is-selected' : ''}`} onClick={() => setSlId(s.id)}>
              <IconTile icon="user" size={40} tone={julehaValid(s) ? 'primary' : 'danger'} />
              <span className="opt__text">
                <strong>{s.name}</strong>
                <span className="caption muted">Juleha {s.juleha}</span>
              </span>
              <Chip tone={julehaValid(s) ? 'success' : 'danger'}>{julehaValid(s) ? 'Valid' : 'Expired'}</Chip>
            </button>
          ))}
          {sl && !julehaValid(sl) && (
            <Alert tone="danger" title="This slaughterer’s Juleha certificate has expired">Control point 2 will be marked as failed, which rejects the batch.</Alert>
          )}
        </div>

        <div className="stack-8">
          <strong className="small">Species</strong>
          <div className="chips-select">
            {rph.species.map(sp => (
              <button key={sp} className={`stage-opt ${species === sp ? 'is-selected' : ''}`} onClick={() => setSpecies(sp)}>{sp}</button>
            ))}
          </div>
        </div>

        <div className="row gap-12">
          <label className="field grow">
            <span className="field__label">{rph.kind === 'poultry' ? 'Birds in batch' : 'Head in batch'}</span>
            <span className="stepper">
              <button onClick={() => setHeads(h => Math.max(1, Number(h) - (rph.kind === 'poultry' ? 100 : 1)))} aria-label="Decrease"><Icon name="minus" size={18} /></button>
              <input inputMode="numeric" value={heads} onChange={e => setHeads(e.target.value.replace(/\D/g, ''))} aria-label="Number of animals" />
              <button onClick={() => setHeads(h => Number(h) + (rph.kind === 'poultry' ? 100 : 1))} aria-label="Increase"><span aria-hidden="true">+</span></button>
            </span>
          </label>
          <div className="field grow">
            <span className="field__label">Inspector (Verified account)</span>
            <div className="input" aria-readonly="true">
              <Icon name="shield" size={16} />
              <strong className="small">{inspectorName}</strong>
            </div>
          </div>
        </div>

        {recent.length > 0 && (
          <div className="stack-8">
            <strong className="small">Recent inspections</strong>
            {recent.map(b => (
              <Link key={b.code} href={`/halal/batch/${b.code}`} className="scanrow">
                <ResultMark result={b.verdict === 'rejected' ? 'fail' : 'pass'} />
                <span className="stack-2 grow"><strong className="small">{b.code}</strong><span className="caption muted">{b.time} WIB · {VERDICTS[b.verdict].label}</span></span>
                <Icon name="chevronRight" size={16} />
              </Link>
            ))}
          </div>
        )}

        <span className="spacer" />
        <button className="btn btn--primary btn--lg btn--block" onClick={onStart} disabled={!heads || !species}>
          <Icon name="clipboard" size={20} />Start checklist · {CHECKPOINTS.length} points
        </button>
      </div>
    </div>
  );
}

// ---------------- 2 · one control point per screen ----------------
function CheckStep({ rph, index, answers, setAnswer, onBack, onNext, onExit, expiredSlaughterer }) {
  const cp = CHECKPOINTS[index];
  const a = answers[cp.id] || {};
  const sev = SEVERITY[cp.severity];
  const canNA = cp.allowNA;
  const needsNote = a.result === 'fail' && !(a.note || '').trim();
  const running = verdictOf(Object.fromEntries(CHECKPOINTS.map(c => [c.id, answers[c.id]?.result || 'pass'])));
  const v = VERDICTS[running];

  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-18">
        <div className="stack-8">
          <div className="row row--between">
            <span className="caption muted">Control point {index + 1} of {CHECKPOINTS.length} · {rph.code}</span>
            <Chip tone={v.tone} icon={v.icon}>{v.short}</Chip>
          </div>
          <div className="seg">
            {CHECKPOINTS.map((c, i) => {
              const r = answers[c.id]?.result;
              return <span key={c.id} style={{ height: 6 }} className={`seg__item ${r === 'fail' ? 'is-fail' : r ? 'is-on' : i === index ? 'is-current' : ''}`} />;
            })}
          </div>
        </div>

        <div className="cpfocus">
          <div className="row row--between">
            <IconTile icon={cp.icon} size={52} tone={cp.severity === 'critical' ? 'danger' : cp.severity === 'major' ? 'accent' : 'primary'} />
            <Chip tone={sev.tone} large>{sev.label}</Chip>
          </div>
          <h1 className="h2">{cp.title}</h1>
          <p className="muted">{cp.detail}</p>
          <span className="caption subtle">{cp.ref}</span>
          {cp.id === 'stunning' && rph.stunning && <Chip icon="flash">Site method: {rph.stunMethod}</Chip>}
        </div>

        <div className={`verdict-pick ${canNA ? 'has-na' : ''}`} role="radiogroup" aria-label="Result">
          <button role="radio" disabled={cp.id === 'slaughterer' && expiredSlaughterer} aria-checked={a.result === 'pass'} className={`vp vp--pass ${a.result === 'pass' ? 'is-on' : ''}`} onClick={() => setAnswer(cp.id, { result: 'pass' })}>
            <Icon name="check" size={26} />Pass
          </button>
          <button role="radio" aria-checked={a.result === 'fail'} className={`vp vp--fail ${a.result === 'fail' ? 'is-on' : ''}`} onClick={() => setAnswer(cp.id, { result: 'fail' })}>
            <Icon name="x" size={26} />Fail
          </button>
          {canNA && (
            <button role="radio" aria-checked={a.result === 'na'} className={`vp vp--na ${a.result === 'na' ? 'is-on' : ''}`} onClick={() => setAnswer(cp.id, { result: 'na' })}>
              <Icon name="minus" size={26} />N/A
            </button>
          )}
        </div>

        {a.auto && <Alert tone="info" title="Pre-filled from site records">{a.note} Confirm or change it.</Alert>}

        {a.result === 'fail' && (
          <div className="stack-10">
            <Alert tone={sev.tone === 'info' ? 'info' : sev.tone} title={cp.severity === 'critical' ? 'This batch will be marked NOT HALAL' : cp.severity === 'major' ? 'Finding: corrective action due in 7 days' : 'Recorded as an observation'}>
              {sev.effect}
            </Alert>
            <label className="field">
              <span className="field__label">What did you observe? <span className="text-danger">*</span></span>
              <textarea className="textarea" rows={3} maxLength={1000} value={a.note || ''} placeholder="e.g. jugular vein left intact on 1 head"
                onChange={e => setAnswer(cp.id, { note: e.target.value })} />
            </label>
            <label className="btn btn--secondary btn--block filepick">
              <Icon name="camera" size={18} />{a.photos?.length ? `${a.photos.length} photo(s) attached · add more` : 'Attach photo evidence'}
              <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple
                onChange={e => {
                  setAnswer(cp.id, { photos: [...(a.photos || []), ...Array.from(e.target.files || [])] });
                  e.target.value = '';
                }} />
            </label>
            <span className="caption muted">Demo photos only. Photos are visible on the public batch page. Limit 3.5 MB total.</span>
            {a.photos?.length > 0 && (
              <button type="button" className="btn btn--ghost" onClick={() => setAnswer(cp.id, { photos: [] })}>Remove attached photos</button>
            )}
          </div>
        )}

        <span className="spacer" />
        <div className="row gap-12">
          <button className="btn btn--secondary btn--lg btn--grow" onClick={onBack}><Icon name="arrowLeft" size={20} />Back</button>
          <button className="btn btn--primary btn--lg btn--grow" onClick={onNext} disabled={!a.result || needsNote}>
            {index === CHECKPOINTS.length - 1 ? 'Review' : 'Next'}<Icon name="arrowRight" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------- 3 · review & submit ----------------
function ReviewStep({ rph, sl, species, heads, inspectorName, answers, onEdit, onSubmit, onExit, busy, error }) {
  const results = useMemo(() => Object.fromEntries(CHECKPOINTS.map(c => [c.id, answers[c.id]?.result || 'pass'])), [answers]);
  const verdict = verdictOf(results);
  const v = VERDICTS[verdict];
  return (
    <div className="phone">
      {busy ? null : <TopBar title="Inspector Portal" onExit={onExit} />}
      <div className="phone__body stack-18">
        <div className={`verdict verdict--${v.tone} verdict--compact`}>
          <span className="verdict__icon"><Icon name={v.icon} size={28} /></span>
          <div className="stack-2"><span className="overline">Verdict</span><strong className="h3">{v.label}</strong><span className="small">{v.desc}</span></div>
        </div>
        <div className="card checklist">
          <div className="stack-2">
            <strong>{rph.name}</strong>
            <span className="caption muted">{Number(heads).toLocaleString('en-US')} {species.toLowerCase()} · {sl?.name} · Inspector: {inspectorName}</span>
          </div>
          <hr />
          {CHECKPOINTS.map((c, i) => (
            <button key={c.id} className="review-row" disabled={busy} onClick={() => onEdit(i)}>
              <ResultMark result={results[c.id]} />
              <span className="stack-2 grow">
                <strong className="small">{c.no}. {c.short}</strong>
                {results[c.id] === 'fail' && <span className="caption text-danger">{answers[c.id]?.note}</span>}
              </span>
              <Icon name="chevronRight" size={16} />
            </button>
          ))}
        </div>
        <span className="caption muted center">Tap any point to change it. Submitting signs the record as {inspectorName}.</span>
        {error && <Alert tone="danger" title="Inspection could not be saved">{error}</Alert>}
        <button disabled={busy} className={`btn btn--lg btn--block ${verdict === 'rejected' ? 'btn--danger' : 'btn--primary'}`} onClick={onSubmit}>
          <Icon name="upload" size={20} />{busy ? 'Saving inspection…' : verdict === 'rejected' ? 'Submit & hold batch' : 'Submit verdict'}
        </button>
      </div>
    </div>
  );
}

// ---------------- 5 · done ----------------
function DoneStep({ batch, qr, rph, onAnother, onExit }) {
  const v = VERDICTS[batch.verdict];
  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-24 center-x">
        <span className={`badge-ok badge-ok--${v.tone}`}><Icon name={v.icon} size={40} /></span>
        <div className="stack-8 center">
          <h1 className="h1">{v.label}</h1>
          <p className="muted">{rph.name} · {batch.time} WIB</p>
        </div>
        <div className="label-preview">
          <img className="label-preview__qr" src={qr} alt="QR code for public batch verification" />
          <div className="stack-2">
            <span className="overline">Batch label</span>
            <strong className="h3">{batch.code}</strong>
            <span className="caption muted">Scan to verify on another device</span>
          </div>
        </div>
        <span className="spacer" />
        <div className="stack-10 w-full">
          <Link href={`/halal/batch/${batch.code}`} className="btn btn--primary btn--lg btn--block"><Icon name="external" size={20} />Open public verification page</Link>
          <button className="btn btn--secondary btn--lg btn--block" onClick={onAnother}><Icon name="clipboard" size={20} />Inspect another batch</button>
        </div>
      </div>
    </div>
  );
}
