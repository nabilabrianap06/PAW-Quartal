import { createHash, randomUUID } from 'node:crypto';
import { ANIMALS, STAGES } from './data';
import { getDatabase } from './local-db';
import { fmtTimeWIB } from './week';

function findAnimal(id) {
  return ANIMALS.find(animal => animal.id.toLowerCase() === String(id).toLowerCase());
}

function readUpdates(animalId) {
  const query = `
    SELECT updates.animal_id, updates.stage, updates.recorded_at, photos.id AS photo_id
    FROM stage_updates AS updates
    LEFT JOIN photos ON photos.animal_id = updates.animal_id AND photos.stage = updates.stage
  `;
  const order = ' ORDER BY updates.stage, photos.rowid';
  const db = getDatabase();
  return animalId
    ? db.prepare(query + ' WHERE updates.animal_id = ?' + order).all(animalId)
    : db.prepare(query + order).all();
}

function applyUpdates(animal, updates) {
  if (!updates.length) return animal;

  const stage = Math.max(animal.stage, updates.at(-1).stage);
  const stageTimes = [...animal.stageTimes];
  const media = new Map(animal.media.map(group => [group.stage, { ...group, items: [...group.items] }]));
  let latest = 0;
  let currentStartedAt = stage === animal.stage ? animal.currentStartedAt : null;

  for (const update of updates) {
    const time = fmtTimeWIB(new Date(update.recorded_at));
    latest = Math.max(latest, update.recorded_at);
    if (update.stage === stage && stage < STAGES.length) currentStartedAt = time;
    else stageTimes[update.stage - 1] = time;

    if (update.photo_id) {
      const group = media.get(update.stage) || { stage: update.stage, time, items: [] };
      group.time = time;
      group.items.push({ label: STAGES[update.stage - 1], kind: 'photo', url: `/api/photos/${update.photo_id}` });
      media.set(update.stage, group);
    }
  }

  return {
    ...animal, stage, stageTimes, currentStartedAt,
    media: [...media.values()].sort((a, b) => a.stage - b.stage),
    updatedAt: fmtTimeWIB(new Date(latest)),
  };
}

export async function getAnimals() {
  const byAnimal = new Map();
  for (const update of readUpdates()) {
    if (!byAnimal.has(update.animal_id)) byAnimal.set(update.animal_id, []);
    byAnimal.get(update.animal_id).push(update);
  }
  return ANIMALS.map(animal => applyUpdates(animal, byAnimal.get(animal.id) || []));
}

export async function getAnimal(id) {
  const animal = findAnimal(id);
  return animal ? applyUpdates(animal, readUpdates(animal.id)) : null;
}

export function recordStage(id, stage, photo, now = new Date()) {
  const animal = findAnimal(id);
  if (!animal) return { status: 'unknown' };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const saved = db.prepare('SELECT MAX(stage) AS stage FROM stage_updates WHERE animal_id = ?').get(animal.id);
    if (stage < Math.max(animal.stage, saved.stage ?? 0)) {
      db.exec('ROLLBACK');
      return { status: 'outdated' };
    }
    db.prepare(`
      INSERT INTO stage_updates (animal_id, stage, recorded_at)
      VALUES (?, ?, ?) ON CONFLICT (animal_id, stage) DO NOTHING
    `).run(animal.id, stage, now.getTime());
    if (photo) {
      const digest = createHash('sha256').update(photo.bytes).digest('hex');
      db.prepare(`
        INSERT INTO photos (id, animal_id, stage, digest, mime_type, bytes)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (animal_id, stage, digest) DO NOTHING
      `).run(randomUUID(), animal.id, stage, digest, photo.type, photo.bytes);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return { status: 'saved', time: fmtTimeWIB(now), animal: applyUpdates(animal, readUpdates(animal.id)) };
}

export function getPhoto(id) {
  return getDatabase().prepare('SELECT mime_type, bytes FROM photos WHERE id = ?').get(id);
}

export async function getStats() {
  const animals = await getAnimals();
  const total = animals.length;
  const completed = animals.filter(a => a.stage >= STAGES.length).length;
  const progress = animals.reduce((s, a) => s + a.stage / STAGES.length, 0) / total;
  const weight = animals.reduce((s, a) => s + a.liveWeight, 0);
  const byType = animals.reduce((m, a) => ({ ...m, [a.type]: (m[a.type] || 0) + 1 }), {});
  return { total, completed, percent: Math.round(progress * 100), weight, byType };
}
