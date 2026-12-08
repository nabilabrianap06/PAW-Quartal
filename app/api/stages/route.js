import { revalidatePath } from 'next/cache';
import { DEFAULT_QURBAN_LOCATION, findQurbanLocation, STAGES } from '@/lib/data';
import { validCommitteePin } from '@/lib/committee-pin';
import { PHOTO_SIGNATURES } from '@/lib/photo-files';
import { recordStage } from '@/lib/repository';

const MAX_PHOTO_SIZE = 4 * 1024 * 1024;
export async function POST(request) {
  if (!validCommitteePin(request)) {
    return Response.json({ error: 'Incorrect committee PIN.' }, { status: 403 });
  }
  if (Number(request.headers.get('content-length')) > MAX_PHOTO_SIZE + 16_384) {
    return Response.json({ error: 'The photo must be under 4 MB.' }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const id = form?.get('animalId');
  const stage = Number(form?.get('stage'));
  if (typeof id !== 'string' || !Number.isInteger(stage) || stage < 1 || stage > STAGES.length) {
    return Response.json({ error: 'Select a valid animal and stage.' }, { status: 400 });
  }

  const location = findQurbanLocation(form.get('location') ?? DEFAULT_QURBAN_LOCATION.id);
  if (!location) return Response.json({ error: 'Select a valid Qurban location.' }, { status: 400 });

  const file = form.get('photo');
  let photo;
  if (file !== null) {
    if (!(file instanceof File) || !Object.hasOwn(PHOTO_SIGNATURES, file.type)) {
      return Response.json({ error: 'Choose a JPEG, PNG, or WebP photo.' }, { status: 415 });
    }
    if (file.size > MAX_PHOTO_SIZE) {
      return Response.json({ error: 'The photo must be under 4 MB.' }, { status: 413 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!PHOTO_SIGNATURES[file.type](bytes)) {
      return Response.json({ error: 'This file does not match the selected photo format.' }, { status: 415 });
    }
    photo = { type: file.type, bytes };
  }

  const result = await recordStage(id, stage, photo, location.id);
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
