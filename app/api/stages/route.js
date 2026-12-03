import { revalidatePath } from 'next/cache';
import { DEMO_PIN, STAGES } from '@/lib/data';
import { recordStage } from '@/lib/repository';

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const SIGNATURES = {
  'image/jpeg': bytes => bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/png': bytes => bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  'image/webp': bytes => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
};

export async function POST(request) {
  if (request.headers.get('x-committee-pin') !== DEMO_PIN.panit) {
    return Response.json({ error: 'Incorrect committee PIN.' }, { status: 403 });
  }
  if (Number(request.headers.get('content-length')) > MAX_PHOTO_SIZE + 16_384) {
    return Response.json({ error: 'The photo must be under 5 MB.' }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const id = form?.get('animalId');
  const stage = Number(form?.get('stage'));
  if (typeof id !== 'string' || !Number.isInteger(stage) || stage < 1 || stage > STAGES.length) {
    return Response.json({ error: 'Select a valid animal and stage.' }, { status: 400 });
  }

  const file = form.get('photo');
  let photo;
  if (file !== null) {
    if (!(file instanceof File) || !Object.hasOwn(SIGNATURES, file.type)) {
      return Response.json({ error: 'Choose a JPEG, PNG, or WebP photo.' }, { status: 415 });
    }
    if (file.size > MAX_PHOTO_SIZE) {
      return Response.json({ error: 'The photo must be under 5 MB.' }, { status: 413 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!SIGNATURES[file.type](bytes)) {
      return Response.json({ error: 'This file does not match the selected photo format.' }, { status: 415 });
    }
    photo = { type: file.type, bytes };
  }

  const result = recordStage(id, stage, photo);
  if (result.status === 'unknown') {
    return Response.json({ error: 'Animal not found.' }, { status: 404 });
  }
  if (result.status === 'outdated') {
    return Response.json({ error: 'This animal is already at a later stage. Reload the portal to see its current stage.' }, { status: 409 });
  }

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/panit');
  revalidatePath('/hewan/[id]', 'page');
  return Response.json(result);
}
