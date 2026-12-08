// Halal Monitor — year-round mode of Quartal.
// Mock data + pure helpers. Shapes mirror the planned Google Sheets tabs
// (Slaughterhouses, Slaughterers, Checkpoints, Batches, Findings), so
// lib/halal-repository.js can later read the real spreadsheet without UI changes.
//
// IMPORTANT: every slaughterhouse, person and certificate number below is
// FICTIONAL demo data. The checklist is derived from the references cited on
// each checkpoint; it is a monitoring aid, not an official BPJPH audit form.
//
// This module has no server-only imports, so client components (the inspector
// portal, locally saved batches) can use the same helpers.

// ---------------------------------------------------------------------------
// Halal control points (titik kritis kehalalan)
// ---------------------------------------------------------------------------
import { halalDemoEvidence } from './demo-photos';

export const CHECKPOINTS = [
  {
    id: 'animal', no: 1, icon: 'heart', severity: 'critical',
    title: 'Halal, live and healthy animal',
    short: 'Live, healthy animal',
    detail: 'The species is halal, the animal is alive at the moment of the cut, and it passed the ante-mortem health check by the veterinarian.',
    ref: 'Fatwa MUI 12/2009 · Permentan 13/2010',
  },
  {
    id: 'slaughterer', no: 2, icon: 'user', severity: 'critical',
    title: 'Qualified Muslim slaughterer',
    short: 'Certified Juleha',
    detail: 'The slaughter is done by an adult, sane Muslim who understands the procedure and holds a valid Juru Sembelih Halal (Juleha) competency certificate.',
    ref: 'Fatwa MUI 12/2009 · BNSP Juleha competency',
  },
  {
    id: 'tasmiyah', no: 3, icon: 'volume', severity: 'critical',
    title: 'Basmalah for every animal',
    short: 'Basmalah recited',
    detail: 'The slaughterer says “Bismillahi Allahu Akbar” for each animal, in person and not from a recording.',
    ref: 'Fatwa MUI 12/2009',
  },
  {
    id: 'knife', no: 4, icon: 'knife', severity: 'major',
    title: 'Sharp, permitted knife',
    short: 'Sharp knife',
    detail: 'The knife is sharp, long enough for the species, and not made of bone, tooth or nail. It is sharpened out of the animal’s sight.',
    ref: 'Fatwa MUI 12/2009 · SNI 99003:2018',
  },
  {
    id: 'stunning', no: 5, icon: 'flash', severity: 'critical', allowNA: true,
    title: 'Reversible stunning only',
    short: 'Stunning reversible',
    detail: 'If stunning is used, it does not kill or permanently injure the animal (no skull fracture) and the animal is still alive when cut. Mark N/A when no stunning is used.',
    ref: 'Fatwa MUI 12/2009 · SNI 99003:2018',
  },
  {
    id: 'cut', no: 6, icon: 'activity', severity: 'critical',
    title: 'Three channels severed',
    short: 'Hulqum, mari’, wadajain cut',
    detail: 'One continuous cut at the neck severs the trachea (hulqum), the oesophagus (mari’) and both jugular veins (wadajain), without lifting the knife.',
    ref: 'Fatwa MUI 12/2009 · SNI 99003:2018',
  },
  {
    id: 'bleed', no: 7, icon: 'droplet', severity: 'critical',
    title: 'Full bleed-out, death confirmed',
    short: 'Death before processing',
    detail: 'Blood drains completely and death from the slaughter is confirmed (no reflexes) before scalding, skinning or cutting begins.',
    ref: 'Fatwa MUI 12/2009 · SNI 99003:2018',
  },
  {
    id: 'segregation', no: 8, icon: 'split', severity: 'major',
    title: 'Halal / non-halal segregation',
    short: 'Segregated line',
    detail: 'Halal carcasses, tools, hooks and chillers are separated from any non-halal material, and the site shares no facility with pig processing.',
    ref: 'BPJPH Kepkaban 160/2026 (SJPH for slaughter)',
  },
  {
    id: 'traceability', no: 9, icon: 'tag', severity: 'minor',
    title: 'Traceable batch label',
    short: 'Label & record complete',
    detail: 'Each carcass or crate carries the batch code, date and slaughterer, and the batch record is complete.',
    ref: 'BPJPH Kepkaban 160/2026',
  },
  {
    id: 'welfare', no: 10, icon: 'compass', severity: 'minor',
    title: 'Humane handling, facing qibla',
    short: 'Welfare & sunnah',
    detail: 'Calm handling, no animal slaughtered in view of another, and the animal faces the qibla (sunnah).',
    ref: 'Ditjen PKH animal-welfare guideline 2021',
  },
];

export const CHECKPOINT_BY_ID = Object.fromEntries(CHECKPOINTS.map(c => [c.id, c]));

export const SEVERITY = {
  critical: { label: 'Critical', weight: 3, tone: 'danger', effect: 'A failure makes the whole batch not halal.' },
  major: { label: 'Major', weight: 2, tone: 'warning', effect: 'Batch stays verified, but a corrective action is due within 7 days.' },
  minor: { label: 'Minor', weight: 1, tone: 'info', effect: 'Recorded as an observation to fix at the next batch.' },
};

export const VERDICTS = {
  verified: { label: 'Halal verified', short: 'Verified', tone: 'success', icon: 'shield', desc: 'Every critical and major control point passed.' },
  finding: { label: 'Verified with finding', short: 'Finding', tone: 'warning', icon: 'alertTriangle', desc: 'All critical points passed; a major finding needs corrective action.' },
  rejected: { label: 'Not halal · rejected', short: 'Rejected', tone: 'danger', icon: 'xCircle', desc: 'A critical control point failed. The batch is held and may not be sold as halal.' },
};

export function verdictOf(results) {
  const failed = CHECKPOINTS.filter(c => results[c.id] === 'fail');
  if (failed.some(c => c.severity === 'critical')) return 'rejected';
  if (failed.some(c => c.severity === 'major')) return 'finding';
  return 'verified';
}

// Batch score: 100 for a clean batch, −3 per minor observation, 70 with a
// major finding, 0 when rejected. Used for the compliance score.
export function batchScore(b) {
  if (b.verdict === 'rejected') return 0;
  const minors = CHECKPOINTS.filter(c => c.severity === 'minor' && b.results[c.id] === 'fail').length;
  return (b.verdict === 'finding' ? 70 : 100) - minors * 3;
}

export function scoreTone(score) {
  if (score == null) return { tone: 'neutral', label: 'No data' };
  if (score >= 95) return { tone: 'success', label: 'Excellent' };
  if (score >= 85) return { tone: 'primary', label: 'Good' };
  if (score >= 70) return { tone: 'warning', label: 'Needs attention' };
  return { tone: 'danger', label: 'Critical' };
}

// ---------------------------------------------------------------------------
// Dates (WIB, UTC+7)
// ---------------------------------------------------------------------------
const DAY = 864e5;
const WIB = 7 * 36e5;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function wibDayIndex(t = Date.now()) { return Math.floor((t + WIB) / DAY); }
export function isoFromDayIndex(i) { return new Date(i * DAY).toISOString().slice(0, 10); }
export function dayIndexFromIso(iso) { return Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY); }
export function todayIso() { return isoFromDayIndex(wibDayIndex()); }
export function daysFromToday(iso) { return dayIndexFromIso(iso) - wibDayIndex(); }
export function addDays(iso, n) { return isoFromDayIndex(dayIndexFromIso(iso) + n); }
export function fmtDate(iso, { dow = false, year = true } = {}) {
  const d = new Date(iso + 'T00:00:00Z');
  return `${dow ? DOW[d.getUTCDay()] + ', ' : ''}${d.getUTCDate()} ${MON[d.getUTCMonth()]}${year ? ' ' + d.getUTCFullYear() : ''}`;
}
export function relDay(iso) {
  const n = -daysFromToday(iso);
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : `${n} days ago`;
}
export function nowWIB() {
  const d = new Date(Date.now() + WIB);
  const p = x => String(x).padStart(2, '0');
  return { iso: d.toISOString().slice(0, 10), time: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}` };
}
export function batchCode(rphCode, iso, n) {
  return `${rphCode}-${iso.slice(2).replace(/-/g, '')}-${n}`;
}

// ---------------------------------------------------------------------------
// Slaughterhouses (RPH = ruminant, RPU = poultry) — FICTIONAL
// ---------------------------------------------------------------------------
// Offsets are in days relative to today, so certificate states stay realistic.
export const SLAUGHTERHOUSES = [
  {
    id: 'RPH-01', code: 'SBR', name: 'RPH Sembada Raya', kind: 'ruminant',
    city: 'Sleman', province: 'DI Yogyakarta', owner: 'Regency government',
    capacity: '40 cattle · 60 goats per day', species: ['Cattle', 'Goat', 'Sheep'],
    stunning: false, supervisor: 'drh. Ratna Wulandari', inspectors: ['Fikri Maulana', 'Nadia Putri'],
    quality: 0.006, cert: { no: 'ID3411000087654-0125', issuedOffset: -310, expiresOffset: 420 },
    slaughterers: [
      { id: 'J-101', name: 'Ahmad Syarifuddin', juleha: 'JLH-34-01127', expiresOffset: 640 },
      { id: 'J-102', name: 'Muhammad Ridwan', juleha: 'JLH-34-01188', expiresOffset: 510 },
      { id: 'J-103', name: 'Slamet Riyadi', juleha: 'JLH-34-01203', expiresOffset: 300 },
    ],
  },
  {
    id: 'RPH-02', code: 'MTB', name: 'RPH Mitra Ternak', kind: 'ruminant',
    city: 'Bantul', province: 'DI Yogyakarta', owner: 'Private',
    capacity: '25 cattle per day', species: ['Cattle'],
    stunning: true, stunMethod: 'Non-penetrative captive bolt', supervisor: 'Ir. Hadi Kusuma', inspectors: ['Nadia Putri'],
    quality: 0.02, cert: { no: 'ID3402000045120-0225', issuedOffset: -105, expiresOffset: 260 },
    slaughterers: [
      { id: 'J-201', name: 'Yusuf Mansur', juleha: 'JLH-34-02011', expiresOffset: 380 },
      { id: 'J-202', name: 'Bambang Hartono', juleha: 'JLH-34-02034', expiresOffset: 220 },
      { id: 'J-203', name: 'Darmaji', juleha: 'JLH-34-01890', expiresOffset: -12 },
    ],
    script: [{ k: 2, batch: 1, cp: 'segregation', note: 'Hooks from the non-halal casing line were reused on the halal chiller rail.' }],
  },
  {
    id: 'RPU-03', code: 'BKU', name: 'RPU Barokah Unggas', kind: 'poultry',
    city: 'Kulon Progo', province: 'DI Yogyakarta', owner: 'Private',
    capacity: '4,000 birds per day', species: ['Chicken'],
    stunning: true, stunMethod: 'Low-voltage water bath', supervisor: 'Siti Aminah, S.Pt.', inspectors: ['Fikri Maulana'],
    quality: 0.01, cert: { no: 'ID3401000063388-0525', issuedOffset: -170, expiresOffset: 190 },
    slaughterers: [
      { id: 'J-301', name: 'Abdul Rahman', juleha: 'JLH-34-03002', expiresOffset: 450 },
      { id: 'J-302', name: 'Imam Santoso', juleha: 'JLH-34-03019', expiresOffset: 330 },
    ],
  },
  {
    id: 'RPH-04', code: 'LPG', name: 'RPH Lembah Progo', kind: 'ruminant',
    city: 'Magelang', province: 'Central Java', owner: 'Regency government',
    capacity: '30 cattle · 40 goats per day', species: ['Cattle', 'Goat'],
    stunning: false, supervisor: 'drh. Agus Prasetyo', inspectors: ['Rizal Hakim'],
    quality: 0.025, cert: { no: 'ID3308000021907-0624', issuedOffset: -692, expiresOffset: 38 },
    slaughterers: [
      { id: 'J-401', name: 'Sukardi', juleha: 'JLH-33-04112', expiresOffset: 160 },
      { id: 'J-402', name: 'Hasan Basri', juleha: 'JLH-33-04150', expiresOffset: 90 },
    ],
    script: [{ k: 1, batch: 1, cp: 'traceability', note: '3 carcasses left the chiller without batch tags.' }],
  },
  {
    id: 'RPH-05', code: 'GSW', name: 'RPH Gunung Sewu', kind: 'ruminant',
    city: 'Gunungkidul', province: 'DI Yogyakarta', owner: 'Private',
    capacity: '15 cattle per day', species: ['Cattle', 'Goat'],
    stunning: true, stunMethod: 'Penetrative captive bolt', supervisor: 'Wahyu Nugroho', inspectors: ['Rizal Hakim'],
    quality: 0.05, cert: { no: 'ID3403000098114-0825', issuedOffset: -120, expiresOffset: 245 },
    suspended: { sinceOffset: -3, reason: 'Critical failure at CP-5: stunning caused skull fractures; animals showed no signs of life at the cut. Slaughter halted until re-audit.' },
    haltedDays: 3,
    slaughterers: [
      { id: 'J-501', name: 'Paijo', juleha: 'JLH-34-05007', expiresOffset: 120 },
      { id: 'J-502', name: 'Rudi Hermawan', juleha: 'JLH-34-05021', expiresOffset: 75 },
    ],
    script: [{ k: 3, batch: 1, cp: 'stunning', note: 'Penetrative bolt fractured the skull of 2 head; no breathing or eye reflex observed before the cut.' }],
  },
  {
    id: 'RPU-06', code: 'SFJ', name: 'RPU Sinar Fajar', kind: 'poultry',
    city: 'Klaten', province: 'Central Java', owner: 'Private',
    capacity: '2,500 birds per day', species: ['Chicken'],
    stunning: false, supervisor: 'Lukman Hakim', inspectors: ['Fikri Maulana'],
    quality: 0.015, cert: null, application: 'Halal certification application under review',
    monitoredDays: 10,
    slaughterers: [
      { id: 'J-601', name: 'Joko Susilo', juleha: 'JLH-33-06004', expiresOffset: 700 },
      { id: 'J-602', name: 'Nur Hidayat', juleha: 'JLH-33-06011', expiresOffset: 410 },
    ],
  },
];

export const KIND_LABEL = { ruminant: 'Ruminant (RPH-R)', poultry: 'Poultry (RPH-U)' };

export function julehaValid(s) { return s.expiresOffset > 0; }

// Certificate state, computed from offsets relative to today.
export function certInfo(rph) {
  if (rph.suspended) return { status: 'suspended', tone: 'danger', label: 'Suspended', icon: 'xCircle' };
  if (!rph.cert) return { status: 'pending', tone: 'info', label: 'Certification pending', icon: 'clock' };
  const days = rph.cert.expiresOffset;
  if (days < 0) return { status: 'expired', tone: 'danger', label: 'Certificate expired', icon: 'alert', days };
  if (days <= 60) return { status: 'expiring', tone: 'warning', label: `Expires in ${days} days`, icon: 'clock', days };
  return { status: 'active', tone: 'success', label: 'Certificate active', icon: 'award', days };
}

// ---------------------------------------------------------------------------
// Batch generation (deterministic per slaughterhouse + date)
// ---------------------------------------------------------------------------
const FAIL_NOTES = {
  animal: 'One animal arrived recumbent; vet rejected it but it was moved to the line.',
  slaughterer: 'Cut performed by a trainee without a Juleha certificate.',
  tasmiyah: 'Basmalah not heard for one animal in the sequence.',
  knife: 'Knife blunt after several cuts; it was not resharpened.',
  stunning: 'Stun current exceeded the validated setting.',
  cut: 'Incomplete cut on one animal; jugular vein left intact.',
  bleed: 'Skinning started before bleeding was complete.',
  segregation: 'Halal and non-halal crates stored in the same chiller.',
  traceability: 'Batch tags missing on several carcasses.',
  welfare: 'Animal slaughtered in view of the next animal in the pen.',
};

export const CORRECTIVE = {
  animal: 'Ante-mortem rejection now tagged in red and moved to a separate pen.',
  slaughterer: 'Trainee removed from the line until certified; roster updated.',
  tasmiyah: 'Slaughterer retrained; supervisor spot-checks every 10th animal.',
  knife: 'Second knife and steel added at the station; sharpening log started.',
  stunning: 'Stunner recalibrated and validated by a third party.',
  cut: 'Post-cut check of all three channels added before hoisting.',
  bleed: 'Minimum 3-minute bleed time enforced with a timer.',
  segregation: 'Colour-coded hooks and crates; separate chiller rail assigned.',
  traceability: 'Tagging moved to the hoisting point; tags counted per batch.',
  welfare: 'Visual screen installed between holding pen and slaughter box.',
};

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pad = n => String(n).padStart(2, '0');
const SEV_FACTOR = { critical: 0.1, major: 1, minor: 2.5 };

export function generateBatches(today = wibDayIndex(), days = 30) {
  const out = [];
  for (const r of SLAUGHTERHOUSES) {
    const active = r.slaughterers.filter(julehaValid);
    for (let k = 0; k < days; k++) {
      if (r.monitoredDays && k >= r.monitoredDays) continue;
      if (r.haltedDays && k < r.haltedDays) continue;
      const iso = isoFromDayIndex(today - k);
      const rnd = mulberry32(hash(r.id + iso));
      const count = r.kind === 'poultry' ? 2 : rnd() < 0.6 ? 1 : 2;
      for (let b = 1; b <= count; b++) {
        const sl = active[Math.floor(rnd() * active.length)];
        const species = r.species[Math.floor(rnd() * r.species.length)];
        const heads = r.kind === 'poultry' ? 600 + Math.floor(rnd() * 1400)
          : species === 'Cattle' ? 6 + Math.floor(rnd() * 18) : 10 + Math.floor(rnd() * 30);
        const results = {}, notes = {};
        for (const cp of CHECKPOINTS) {
          if (cp.id === 'stunning' && !r.stunning) { results[cp.id] = 'na'; continue; }
          if (rnd() < r.quality * SEV_FACTOR[cp.severity]) { results[cp.id] = 'fail'; notes[cp.id] = FAIL_NOTES[cp.id]; }
          else results[cp.id] = 'pass';
        }
        const s = r.script?.find(x => x.k === k && x.batch === b);
        if (s) { results[s.cp] = 'fail'; notes[s.cp] = s.note; }
        const startH = r.kind === 'poultry' ? (b === 1 ? 1 : 4) : (b === 1 ? 2 : 4);
        out.push({
          code: batchCode(r.code, iso, b),
          rphId: r.id, date: iso,
          time: `${pad(startH)}:${pad(b === 1 ? 10 + Math.floor(rnd() * 20) : 30 + Math.floor(rnd() * 25))}`,
          species, heads, slaughtererId: sl.id,
          inspector: r.inspectors[Math.floor(rnd() * r.inspectors.length)],
          results, notes,
          evidence: { photos: 3 + Math.floor(rnd() * 4), videos: r.kind === 'ruminant' ? 1 : 0 },
          verdict: verdictOf(results),
        });
      }
    }
  }
  out.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  for (const site of SLAUGHTERHOUSES) {
    const batch = out.find(b => b.rphId === site.id && b.verdict === 'verified')
      ?? out.find(b => b.rphId === site.id);
    if (!batch) continue;

    const demoGroups = halalDemoEvidence(site.kind);
    const photos = demoGroups.reduce((total, group) => total + group.photos.length, 0);
    batch.evidence = { photos, videos: 0, demoGroups };
  }
  return out;
}

// Each failed checkpoint becomes a finding (non-conformance). Findings older
// than 6 days are closed with a corrective action; a critical finding at a
// suspended site stays open until the re-audit.
export function deriveFindings(batches, today = wibDayIndex()) {
  const out = [];
  for (const b of batches) {
    const age = today - dayIndexFromIso(b.date);
    const rph = SLAUGHTERHOUSES.find(r => r.id === b.rphId);
    for (const cp of CHECKPOINTS) {
      if (b.results[cp.id] !== 'fail') continue;
      const open = (cp.severity === 'critical' && rph.suspended) || (age <= 6 && cp.severity !== 'minor');
      out.push({
        id: `NC-${b.code}-${cp.no}`,
        rphId: b.rphId, batchCode: b.code, cpId: cp.id, severity: cp.severity,
        date: b.date, note: b.notes[cp.id],
        status: open ? 'open' : 'closed',
        corrective: open ? null : CORRECTIVE[cp.id],
        due: addDays(b.date, 7),
      });
    }
  }
  return out;
}

// What a qurban animal's slaughter stage looks like through the same checklist.
export const MOSQUE_SLAUGHTERERS = [
  { id: 'J-Q1', name: 'Ust. Mahmud Arifin', juleha: 'JLH-34-00931', expiresOffset: 520 },
  { id: 'J-Q2', name: 'Ust. Hamzah Fadli', juleha: 'JLH-34-00977', expiresOffset: 300 },
];
