import { createHash, randomUUID } from 'node:crypto';
import { ANIMALS, STAGES } from './data';
import { getDatabase } from './local-db';
import { getPostgres } from './postgres-db';
import { fmtTimeWIB } from './week';

function findAnimal(id) {
  return ANIMALS.find(animal => animal.id.toLowerCase() === String(id).toLowerCase());
}

async function readUpdates(animalId) {
  const postgres = getPostgres();
  if (postgres) {
    const filter = animalId ? 'WHERE updates.animal_id = $1' : '';
    const { rows } = await postgres.query(`
      SELECT updates.animal_id, updates.stage, updates.recorded_at, photos.id AS photo_id
      FROM quartal.stage_updates AS updates
      LEFT JOIN quartal.photos AS photos ON photos.animal_id = updates.animal_id AND photos.stage = updates.stage
      ${filter}
      ORDER BY updates.stage, photos.upload_order
    `, animalId ? [animalId] : []);
    return rows;
  }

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
    const time = fmtTimeWIB(new Date(Number(update.recorded_at)));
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

export async function getAnimals(locationId) {
  const byAnimal = new Map();
  for (const update of await readUpdates()) {
    if (!byAnimal.has(update.animal_id)) byAnimal.set(update.animal_id, []);
    byAnimal.get(update.animal_id).push(update);
  }
  return ANIMALS
    .filter(animal => !locationId || animal.qurbanLocationId === locationId)
    .map(animal => applyUpdates(animal, byAnimal.get(animal.id) || []));
}

export async function getAnimal(id) {
  const animal = findAnimal(id);
  return animal ? applyUpdates(animal, await readUpdates(animal.id)) : null;
}

export async function recordStage(id, stage, photo, locationId, now = new Date()) {
  const animal = findAnimal(id);
  if (!animal || animal.qurbanLocationId !== locationId) return { status: 'unknown' };

  const recordedAt = now.getTime();
  const evidence = photo && { ...photo, id: randomUUID(), digest: createHash('sha256').update(photo.bytes).digest('hex') };
  const postgres = getPostgres();
  const saved = postgres
    ? await recordPostgresStage(postgres, animal, stage, evidence, recordedAt)
    : recordLocalStage(animal, stage, evidence, recordedAt);
  if (!saved) return { status: 'outdated' };

  return { status: 'saved', time: fmtTimeWIB(now), animal: applyUpdates(animal, await readUpdates(animal.id)) };
}

async function recordPostgresStage(postgres, animal, stage, photo, recordedAt) {
  const client = await postgres.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended('quartal-stage:' || $1, 0))", [animal.id]);
    const { rows: [saved] } = await client.query(
      'SELECT MAX(stage) AS stage FROM quartal.stage_updates WHERE animal_id = $1',
      [animal.id],
    );
    if (stage < Math.max(animal.stage, saved.stage ?? 0)) {
      await client.query('ROLLBACK');
      return false;
    }

    await client.query(
      `INSERT INTO quartal.stage_updates (animal_id, stage, recorded_at)
       VALUES ($1, $2, $3) ON CONFLICT (animal_id, stage) DO NOTHING`,
      [animal.id, stage, recordedAt],
    );
    if (photo) {
      await client.query(
        `INSERT INTO quartal.photos (id, animal_id, stage, digest, mime_type, bytes)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (animal_id, stage, digest) DO NOTHING`,
        [photo.id, animal.id, stage, photo.digest, photo.type, photo.bytes],
      );
    }

    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function recordLocalStage(animal, stage, photo, recordedAt) {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const saved = db.prepare('SELECT MAX(stage) AS stage FROM stage_updates WHERE animal_id = ?').get(animal.id);
    if (stage < Math.max(animal.stage, saved.stage ?? 0)) {
      db.exec('ROLLBACK');
      return false;
    }
    db.prepare(`
      INSERT INTO stage_updates (animal_id, stage, recorded_at)
      VALUES (?, ?, ?) ON CONFLICT (animal_id, stage) DO NOTHING
    `).run(animal.id, stage, recordedAt);
    if (photo) {
      db.prepare(`
        INSERT INTO photos (id, animal_id, stage, digest, mime_type, bytes)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (animal_id, stage, digest) DO NOTHING
      `).run(photo.id, animal.id, stage, photo.digest, photo.type, photo.bytes);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return true;
}

export async function getPhoto(id) {
  const postgres = getPostgres();
  if (postgres) {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null;
    const { rows: [photo] } = await postgres.query(
      `SELECT mime_type, bytes FROM quartal.photos WHERE id = $1
       UNION ALL SELECT mime_type, bytes FROM quartal.inspection_photos WHERE id = $1`,
      [id],
    );
    return photo;
  }

  return getDatabase().prepare(
    `SELECT mime_type, bytes FROM photos WHERE id = ?
     UNION ALL SELECT mime_type, bytes FROM inspection_photos WHERE id = ?`,
  ).get(id, id);
}

export function summarizeAnimals(animals) {
  const total = animals.length;
  const completed = animals.filter(a => a.stage >= STAGES.length).length;
  const progress = animals.reduce((s, a) => s + a.stage / STAGES.length, 0) / (total || 1);
  const weight = animals.reduce((s, a) => s + a.liveWeight, 0);
  const byType = animals.reduce((m, a) => ({ ...m, [a.type]: (m[a.type] || 0) + 1 }), {});
  return { total, completed, percent: Math.round(progress * 100), weight, byType };
}
