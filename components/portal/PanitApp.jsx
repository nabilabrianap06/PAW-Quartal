'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import { Alert, Chip, Placeholder } from '../ui';
import { PinScreen, PortalRoleGate, TopBar, lockPortal } from './shared';
import { STAGES } from '@/lib/data';
import { notifySessionChange } from '@/lib/session';

const pad = n => String(n).padStart(2, '0');
const INITIAL_ANIMAL_ID = 'C-07';

export default function PanitApp({ animals: initial, location }) {
  return (
    <PortalRoleGate requiredRole="panit" portalName="Field Committee Portal">
      <PanitWorkflow initial={initial} location={location} />
    </PortalRoleGate>
  );
}

function PanitWorkflow({ initial, location }) {
  const initialAnimal = initial.find(animal => animal.id === INITIAL_ANIMAL_ID) ?? initial[0];
  const [step, setStep] = useState('pin');
  const [resumeStep, setResumeStep] = useState('select');
  const [animals, setAnimals] = useState(initial);
  const [animalId, setAnimalId] = useState(initialAnimal.id);
  const [stage, setStage] = useState(() => Math.min(STAGES.length, initialAnimal.stage + 1));
  const [media, setMedia] = useState(null);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const animal = animals.find(a => a.id === animalId);
  const mediaUrl = media?.url;
  useEffect(() => () => { if (mediaUrl) URL.revokeObjectURL(mediaUrl); }, [mediaUrl]);

  const unlock = useCallback(() => setStep(resumeStep), [resumeStep]);
  async function exit() {
    if (!await lockPortal()) return;
    setResumeStep('select');
    setStep('pin');
    setMedia(null);
    setError('');
  }

  function preview(capture) {
    setMedia(capture);
    setError('');
    setStep('preview');
  }

  async function saveStage() {
    setSaving(true);
    setError('');
    try {
      const form = new FormData();
      form.set('animalId', animal.id);
      form.set('location', location.id);
      form.set('stage', String(stage));
      if (media?.kind === 'photo') form.set('photo', media.blob, media.name || 'photo.jpg');
      const response = await fetch('/api/stages', {
        method: 'POST',
        body: form,
      });
      const saved = await response.json();
      if (response.status === 401 || response.status === 403) {
        notifySessionChange();
        setResumeStep('preview');
        setStep('pin');
        return;
      }
      if (!response.ok) throw new Error(saved.error || 'The stage could not be saved. Try again.');
      setAnimals(list => list.map(a => a.id === saved.animal.id ? saved.animal : a));
      setResult({ time: saved.time, photoSaved: media?.kind === 'photo' });
      setMedia(null);
      setStep('done');
    } catch (failure) {
      setError(failure.message || 'The stage could not be saved. Try again.');
    } finally {
      setSaving(false);
    }
  }

  if (step === 'pin') return <PinScreen portal="Field Committee Portal" locationName={location.name} onSuccess={unlock} />;
  if (step === 'select') return (
    <SelectStep locationName={location.name} animals={animals} animalId={animalId} setAnimalId={(id) => {
      setAnimalId(id);
      setStage(Math.min(STAGES.length, animals.find(a => a.id === id).stage + 1));
    }} stage={stage} setStage={setStage} onNext={() => setStep('camera')} onStageOnly={() => preview(null)} onExit={exit} />
  );
  if (step === 'camera') return (
    <CameraStep animal={animal} stage={stage} onCancel={() => setStep('select')} onCaptured={preview} />
  );
  if (step === 'preview') return (
    <PreviewStep animal={animal} stage={stage} media={media} saving={saving} error={error}
      onRetake={() => { setMedia(null); setStep(media ? 'camera' : 'select'); }}
      onConfirm={saveStage} />
  );
  return (
    <DoneStep locationName={location.name} animal={animal} result={result} onExit={exit} onList={() => {
      setStage(Math.min(STAGES.length, animal.stage + 1));
      setStep('select');
    }} />
  );
}

// ---------------- P3 choose animal & stage ----------------
function SelectStep({ locationName, animals, animalId, setAnimalId, stage, setStage, onNext, onStageOnly, onExit }) {
  const [q, setQ] = useState('');
  const current = animals.find(a => a.id === animalId);
  const list = animals
    .filter(a => a.stage < 7 || a.id === animalId)
    .filter(a => !q || a.id.toLowerCase().includes(q.toLowerCase()));
  const shown = q ? list.slice(0, 6) : [current, ...list.filter(a => a.id !== animalId)].slice(0, 3);

  return (
    <div className="phone">
      <TopBar title="Field Portal" locationName={locationName} onExit={onExit} />
      <div className="phone__body stack-18">
        <div className="stack-4">
          <h1 className="h2">Record a stage</h1>
          <p className="small muted">Pick the animal, then the stage you’re documenting.</p>
        </div>
        <label className="input input--search">
          <Icon name="search" size={18} />
          <input placeholder="Search animal ID" aria-label="Search animal ID" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <div className="stack-8">
          {shown.map(a => (
            <button key={a.id} className={`opt ${a.id === animalId ? 'is-selected' : ''}`} onClick={() => setAnimalId(a.id)}>
              <Placeholder className="opt__thumb" iconSize={16} />
              <span className="opt__text">
                <strong>{a.id} · {a.type}</strong>
                <span className="caption muted">{a.location} · now: {STAGES[a.stage - 1]}</span>
              </span>
              <span className="radio" />
            </button>
          ))}
          {shown.length === 0 && <span className="small muted">No animal matches “{q}”.</span>}
        </div>
        <div className="stack-10">
          <div className="row row--between">
            <strong className="small">Stage to document</strong>
            {current.stage < 7 && <Chip tone="primary">Next: Stage {Math.min(7, current.stage + 1)}</Chip>}
          </div>
          <div className="stages">
            {STAGES.map((s, i) => {
              const n = i + 1, done = n < current.stage;
              return (
                <button key={s} className={`stage-opt ${stage === n ? 'is-selected' : ''} ${done ? 'is-done' : ''}`} onClick={() => setStage(n)} disabled={done}>
                  {done ? <Icon name="check" size={14} /> : <b>{n}</b>}{s}
                </button>
              );
            })}
          </div>
        </div>
        <span className="spacer" />
        <button className="btn btn--primary btn--lg btn--block" onClick={onNext}><Icon name="camera" size={20} />Add documentation</button>
        <button className="btn btn--ghost btn--block" onClick={onStageOnly}>Continue without photo</button>
      </div>
    </div>
  );
}

// ---------------- P4 camera (US-08) ----------------
function CameraStep({ animal, stage, onCancel, onCaptured }) {
  const videoRef = useRef(null);
  const fileInput = useRef(null);
  const streamRef = useRef(null);
  const recRef = useRef(null);
  const chunks = useRef([]);
  const startedAt = useRef(0);
  const [mode, setMode] = useState('photo');
  const [facing, setFacing] = useState('environment');
  const [status, setStatus] = useState('starting'); // starting | live | unavailable
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function start() {
      setStatus('starting');
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: mode === 'video' });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }
        setStatus('live');
      } catch {
        if (!cancelled) setStatus('unavailable');
      }
    }
    start();
    return () => { cancelled = true; streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; };
  }, [facing, mode]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [recording]);

  function choosePhoto(blob, name) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) || blob.size > 4 * 1024 * 1024) {
      setError('Choose a JPEG, PNG, or WebP photo under 4 MB.');
      return;
    }
    onCaptured({ kind: 'photo', url: URL.createObjectURL(blob), blob, name, mime: blob.type, size: blob.size });
  }

  function takePhoto() {
    const v = videoRef.current;
    if (status !== 'live' || !v?.videoWidth) { setError('Camera is unavailable. Choose a photo from your device.'); return; }
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(blob => {
      if (blob) choosePhoto(blob, 'camera.jpg');
      else setError('Could not capture the photo. Try again or choose a file.');
    }, 'image/jpeg', 0.9);
  }

  function toggleRecord() {
    if (status !== 'live' || typeof MediaRecorder === 'undefined') {
      setError('Video recording is unavailable on this device. You can choose a photo instead.');
      return;
    }
    if (!recording) {
      chunks.current = [];
      let rec;
      try {
        rec = new MediaRecorder(streamRef.current);
      } catch {
        setError('Could not start recording. You can choose a photo instead.');
        return;
      }
      rec.ondataavailable = e => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunks.current, { type: rec.mimeType || 'video/webm' });
        onCaptured({ kind: 'video', url: URL.createObjectURL(blob), mime: blob.type, size: blob.size, duration: Math.round((Date.now() - startedAt.current) / 1000) });
      };
      try {
        rec.start();
      } catch {
        setError('Could not start recording. You can choose a photo instead.');
        return;
      }
      recRef.current = rec;
      startedAt.current = Date.now();
      setElapsed(0);
      setRecording(true);
    } else {
      recRef.current?.stop();
      setRecording(false);
    }
  }

  return (
    <div className="phone phone--dark camera">
      <div className="camera__top">
        <button className="round" onClick={onCancel} aria-label="Close camera"><Icon name="x" size={20} /></button>
        <div className="center stack-2">
          <strong className="small">{animal.id} · Stage {stage}</strong>
          <span className="caption on-dark-muted">{STAGES[stage - 1]}</span>
        </div>
        {recording ? <span className="rec"><i />{pad(Math.floor(elapsed / 60))}:{pad(elapsed % 60)}</span>
          : <button className="round" aria-label="Flash"><Icon name="flash" size={20} /></button>}
      </div>
      <div className="camera__view">
        <video ref={videoRef} playsInline muted className={status === 'live' ? '' : 'is-hidden'} />
        {status !== 'live' && (
          <Placeholder dark icon="camera" iconSize={32} className="camera__ph"
            label={status === 'starting' ? 'Requesting camera permission…' : 'Camera unavailable. You can choose a photo from your device.'} />
        )}
      </div>
      <div className="camera__controls">
        {error && <Alert tone="danger" title="Media unavailable">{error}</Alert>}
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => {
          const [file] = event.target.files;
          if (file) choosePhoto(file, file.name);
          event.target.value = '';
        }} />
        <button type="button" className="btn btn--light" disabled={recording} onClick={() => fileInput.current.click()}>Choose photo from device</button>
        <div className="seg-toggle">
          {['photo', 'video'].map(m => (
            <button key={m} className={mode === m ? 'is-on' : ''} onClick={() => !recording && setMode(m)}>{m === 'photo' ? 'Photo' : 'Video'}</button>
          ))}
        </div>
        <div className="row row--between camera__row">
          <span style={{ width: 48 }} />
          <button className={`shutter ${mode === 'video' ? 'is-video' : ''} ${recording ? 'is-rec' : ''}`} onClick={mode === 'photo' ? takePhoto : toggleRecord} disabled={status !== 'live'}
            aria-label={mode === 'photo' ? 'Take photo' : recording ? 'Stop recording' : 'Start recording'}><i /></button>
          <button className="round round--lg" onClick={() => setFacing(f => (f === 'environment' ? 'user' : 'environment'))} aria-label="Switch camera"><Icon name="switchCam" size={20} /></button>
        </div>
      </div>
    </div>
  );
}

// ---------------- P5 preview ----------------
function fmtSize(b) { return b ? (b > 1024 * 1024 ? (b / 1024 / 1024).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB') : '—'; }
function extOf(mime) { return (mime || '').split('/')[1]?.split(';')[0]?.toUpperCase() || 'FILE'; }

function PreviewStep({ animal, stage, media, saving, error, onRetake, onConfirm }) {
  const isVideo = media?.kind === 'video';
  return (
    <div className="phone phone--dark preview">
      <div className="camera__top">
        <strong>Confirm stage</strong>
        {media && <Chip tone="dark" icon={isVideo ? 'video' : 'image'}>{isVideo ? 'Video preview' : 'Photo'}</Chip>}
      </div>
      {media && (
        <div className="preview__media">
          {isVideo ? <video src={media.url} controls playsInline /> : <img src={media.url} alt="Selected documentation photo" />}
        </div>
      )}
      <div className="sheet stack-16">
        <div className="stack-4">
          <h2 className="h3">{animal.id} · Stage {stage} · {STAGES[stage - 1]}</h2>
          {media && <span className="caption muted">{fmtSize(media.size)} · {extOf(media.mime)}</span>}
        </div>
        {isVideo && <Alert tone="info" title="Video preview only">This demo saves the stage. Choose a photo to attach public documentation.</Alert>}
        {error && <Alert tone="danger" title="Save failed">{error}</Alert>}
        <div className="row gap-12">
          <button className="btn btn--secondary btn--lg btn--grow" onClick={onRetake} disabled={saving}>{media ? 'Change media' : 'Back'}</button>
          <button className="btn btn--primary btn--lg btn--grow" onClick={onConfirm} disabled={saving}>
            <Icon name="check" size={20} />{saving ? 'Saving…' : media?.kind === 'photo' ? 'Save stage & photo' : 'Save stage'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DoneStep({ locationName, animal, result, onList, onExit }) {
  return (
    <div className="phone">
      <TopBar title="Field Portal" locationName={locationName} onExit={onExit} />
      <div className="phone__body stack-24 center-x">
        <span className="badge-ok"><Icon name="check" size={40} /></span>
        <div className="stack-8 center">
          <h1 className="h1">Stage saved</h1>
          <p className="muted">{animal.id} is at Stage {animal.stage} · {STAGES[animal.stage - 1]}</p>
          <Chip icon="clock">{result.time} WIB</Chip>
          {result.photoSaved && <p className="small">The photo is available in public documentation.</p>}
        </div>
        <span className="spacer" />
        <div className="stack-10 w-full">
          <a className="btn btn--primary btn--lg btn--block" href={`/hewan/${animal.id}`} target="_blank" rel="noreferrer">View public tracking</a>
          <button className="btn btn--ghost btn--block" onClick={onList}>Back to animal list</button>
        </div>
      </div>
    </div>
  );
}
