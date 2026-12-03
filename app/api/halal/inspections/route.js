import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import QRCode from 'qrcode';
import { validCommitteePin } from '@/lib/committee-pin';
import { batchCode, CHECKPOINTS, julehaValid, nowWIB, SLAUGHTERHOUSES, verdictOf } from '@/lib/halal-data';
import { saveInspection } from '@/lib/inspection-repository';
import { PHOTO_SIGNATURES } from '@/lib/photo-files';

const MAX_PHOTO_BYTES = 3.5 * 1024 * 1024;
const MAX_PHOTOS = 10;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function POST(request) {
  if (!validCommitteePin(request)) return Response.json({ error: 'Incorrect committee PIN.' }, { status: 403 });
  if (Number(request.headers.get('content-length')) > MAX_PHOTO_BYTES + 65_536) {
    return Response.json({ error: 'Keep total evidence photos under 3.5 MB.' }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  let draft;
  try { draft = JSON.parse(form?.get('inspection')); }
  catch { return Response.json({ error: 'Invalid inspection.' }, { status: 400 }); }
  const rph = SLAUGHTERHOUSES.find(site => site.id === draft?.rphId && !site.suspended);
  const slaughterer = rph?.slaughterers.find(person => person.id === draft.slaughtererId);
  if (!rph || !slaughterer || typeof draft.id !== 'string' || !UUID.test(draft.id)
    || !rph.species.includes(draft.species) || !rph.inspectors.includes(draft.inspector)
    || !Number.isInteger(draft.heads) || draft.heads <= 0 || draft.heads > 100_000) {
    return Response.json({ error: 'Check the site, slaughterer, species, inspector and batch size.' }, { status: 400 });
  }

  const results = {};
  const notes = {};
  for (const point of CHECKPOINTS) {
    const result = draft.results?.[point.id];
    const note = typeof draft.notes?.[point.id] === 'string' ? draft.notes[point.id].trim() : '';
    if (result !== 'pass' && result !== 'fail' && !(result === 'na' && point.allowNA)) {
      return Response.json({ error: 'Record a valid answer for every control point.' }, { status: 400 });
    }
    if (result === 'fail' && (!note || note.length > 1000)) {
      return Response.json({ error: 'Each failed check needs a note of 1–1000 characters.' }, { status: 400 });
    }
    results[point.id] = result;
    if (result === 'fail') notes[point.id] = note;
  }
  if (!julehaValid(slaughterer)) {
    results.slaughterer = 'fail';
    notes.slaughterer ||= `Juleha certificate ${slaughterer.juleha} has expired.`;
  }

  const files = form.getAll('photo');
  if (files.length > MAX_PHOTOS || files.reduce((size, file) => size + (file instanceof File ? file.size : 0), 0) > MAX_PHOTO_BYTES) {
    return Response.json({ error: 'Use up to 10 photos and 3.5 MB of evidence per inspection.' }, { status: 413 });
  }
  const photos = [];
  for (const file of files) {
    if (!(file instanceof File) || !Object.hasOwn(PHOTO_SIGNATURES, file.type)) {
      return Response.json({ error: 'Evidence photos must be JPEG, PNG, or WebP.' }, { status: 415 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!PHOTO_SIGNATURES[file.type](bytes)) {
      return Response.json({ error: 'An evidence photo does not match its file format.' }, { status: 415 });
    }
    photos.push({ id: randomUUID(), type: file.type, bytes });
  }

  const { iso, time } = nowWIB();
  const prefix = batchCode(rph.code, iso, '').slice(0, -1);
  const batch = await saveInspection(draft.id, prefix, {
    rphId: rph.id, date: iso, time, species: draft.species, heads: draft.heads,
    slaughtererId: slaughterer.id, inspector: draft.inspector, results, notes,
    verdict: verdictOf(results),
    evidence: { photos: photos.length, videos: 0, paths: photos.map(photo => `/api/photos/${photo.id}`) },
  }, photos);

  revalidatePath('/halal/inspeksi');
  revalidatePath(`/halal/batch/${batch.code}`);
  let origin = new URL(request.url).origin;
  const browserOrigin = URL.parse(request.headers.get('origin') || '');
  if (browserOrigin?.protocol === 'https:' || browserOrigin?.protocol === 'http:') origin = browserOrigin.origin;
  const url = new URL(`/halal/batch/${batch.code}`, origin);
  const qr = await QRCode.toDataURL(url.href, { width: 192, margin: 2 });
  return Response.json({ batch, qr });
}
