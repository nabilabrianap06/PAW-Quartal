// Data access for the Halal Monitor. Today it reads generated mock data;
// swap these functions for Google Sheets API calls later (Slaughterhouses,
// Batches and Findings tabs). Pages use `revalidate = 60` like the qurban side.
import {
  CHECKPOINTS, MOSQUE_SLAUGHTERERS, SLAUGHTERHOUSES, batchScore, certInfo, deriveFindings,
  generateBatches, isoFromDayIndex, scoreTone, wibDayIndex,
} from './halal-data';
import { getSavedInspection } from './inspection-repository';

// Regenerate once per WIB day so "today" stays correct on a long-running server.
let cache = null;
function db() {
  const day = wibDayIndex();
  if (!cache || cache.day !== day) {
    const batches = generateBatches(day);
    cache = { day, batches, findings: deriveFindings(batches, day) };
  }
  return cache;
}

function avg(xs) { return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null; }

// Compliance score = average batch score over 30 days, minus 15 per open
// critical finding and 5 per open major finding (floored at 0).
function summarize(rph) {
  const { batches, findings, day } = db();
  const own = batches.filter(b => b.rphId === rph.id);
  const open = findings.filter(f => f.rphId === rph.id && f.status === 'open');
  const base = avg(own.map(batchScore));
  const penalty = open.filter(f => f.severity === 'critical').length * 15 + open.filter(f => f.severity === 'major').length * 5;
  const score = base == null ? null : Math.max(0, Math.round((base - penalty) * 10) / 10);

  const series = Array.from({ length: 14 }, (_, i) => {
    const iso = isoFromDayIndex(day - 13 + i);
    const dayBatches = own.filter(b => b.date === iso);
    const worst = dayBatches.some(b => b.verdict === 'rejected') ? 'rejected' : dayBatches.some(b => b.verdict === 'finding') ? 'finding' : dayBatches.length ? 'verified' : null;
    return { date: iso, score: dayBatches.length ? Math.round(avg(dayBatches.map(batchScore))) : null, verdict: worst };
  });

  const cpStats = CHECKPOINTS.map(cp => {
    const applicable = own.filter(b => b.results[cp.id] !== 'na');
    const fails = applicable.filter(b => b.results[cp.id] === 'fail').length;
    return { id: cp.id, checked: applicable.length, fails, rate: applicable.length ? (applicable.length - fails) / applicable.length : null };
  });

  return {
    ...rph,
    cert: rph.cert,
    certInfo: certInfo(rph),
    score, scoreTone: scoreTone(score),
    batches30: own.length,
    heads30: own.reduce((s, b) => s + b.heads, 0),
    verifiedRate: own.length ? Math.round((own.filter(b => b.verdict === 'verified').length / own.length) * 100) : null,
    rejected30: own.filter(b => b.verdict === 'rejected').length,
    openFindings: open.length,
    lastBatch: own[0] || null,
    series, cpStats,
  };
}

export async function getSlaughterhouses() {
  return SLAUGHTERHOUSES.map(summarize);
}

export async function getSlaughterhouse(id) {
  const rph = SLAUGHTERHOUSES.find(r => r.id.toLowerCase() === String(id).toLowerCase());
  return rph ? summarize(rph) : null;
}

export async function getBatches({ rphId, limit } = {}) {
  let list = db().batches;
  if (rphId) list = list.filter(b => b.rphId === rphId);
  return typeof limit === 'number' ? list.slice(0, limit) : list;
}

export async function getBatch(code) {
  const c = String(code).trim().toUpperCase();
  return db().batches.find(b => b.code === c) || await getSavedInspection(c);
}

export async function getFindings({ rphId, status } = {}) {
  return db().findings.filter(f => (!rphId || f.rphId === rphId) && (!status || f.status === status));
}

export async function getHalalStats() {
  const { batches, findings } = db();
  const rphs = SLAUGHTERHOUSES.map(summarize);
  const scored = rphs.filter(r => r.score != null);
  return {
    sites: rphs.length,
    certified: rphs.filter(r => ['active', 'expiring'].includes(r.certInfo.status)).length,
    suspended: rphs.filter(r => r.certInfo.status === 'suspended').length,
    networkScore: Math.round(avg(scored.map(r => r.score)) * 10) / 10,
    batches30: batches.length,
    heads30: batches.reduce((s, b) => s + b.heads, 0),
    verified30: batches.filter(b => b.verdict === 'verified').length,
    finding30: batches.filter(b => b.verdict === 'finding').length,
    rejected30: batches.filter(b => b.verdict === 'rejected').length,
    openFindings: findings.filter(f => f.status === 'open').length,
  };
}

// The qurban "Slaughtering" stage is checked against the same control points.
export async function getQurbanHalalCheck(animal) {
  if (!animal || animal.stage < 2) return null;
  const n = parseInt(animal.id.replace(/\D/g, ''), 10) || 0;
  const slaughterer = MOSQUE_SLAUGHTERERS[n % MOSQUE_SLAUGHTERERS.length];
  const results = Object.fromEntries(CHECKPOINTS.map(c => [c.id, c.id === 'stunning' ? 'na' : 'pass']));
  const time = animal.stage === 2 ? animal.currentStartedAt : animal.stageTimes[1];
  return { results, verdict: 'verified', slaughterer, time };
}
