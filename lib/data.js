// Mock data for Quartal. Shapes mirror the planned Google Sheets tabs, so
// lib/repository.js can later read the real spreadsheet without UI changes.

import { QURBAN_STAGE_PHOTOS } from './demo-photos';

export const MOSQUE = 'Masjid Al-Mustadam';
// Site A/B/C are work areas within each Qurban location.
export const QURBAN_LOCATIONS = [
  { id: 'al-mustadam', name: MOSQUE, code: null },
  { id: 'nur-savana', name: 'Masjid Demo Nur Savana', code: 'NS' },
  { id: 'bintang-timur', name: 'Masjid Demo Bintang Timur', code: 'BT' },
  { id: 'taman-rimba', name: 'Masjid Demo Taman Rimba', code: 'TR' },
  { id: 'teluk-cahaya', name: 'Masjid Demo Teluk Cahaya', code: 'TC' },
];

export const DEFAULT_QURBAN_LOCATION = QURBAN_LOCATIONS[0];

export function findQurbanLocation(id) {
  return QURBAN_LOCATIONS.find(location => location.id === id);
}

export function qurbanLocationHref(path, location, hash = '') {
  const query = location.id === DEFAULT_QURBAN_LOCATION.id ? '' : `?location=${location.id}`;
  return `${path}${query}${hash}`;
}

export const EVENT = 'Idul Adha 1448 H';

export const STAGES = [
  'Arrival',
  'Slaughtering',
  'Skinning',
  'Meat/Bone Separation',
  'Meat Cutting',
  'Distribution',
  'Completed',
];

export const LOCATIONS = {
  'Site A': { label: 'Site A — Main slaughter area', maps: 'https://maps.google.com/?q=Masjid+Al-Mustadam' },
  'Site B': { label: 'Site B — North courtyard', maps: 'https://maps.google.com/?q=Masjid+Al-Mustadam' },
  'Site C': { label: 'Site C — Parking area', maps: 'https://maps.google.com/?q=Masjid+Al-Mustadam' },
};

const NAMES = [
  'H. Ahmad Fauzi', 'Siti Rahmawati', 'Budi Santoso', 'Dewi Lestari', 'Rizky Pratama', 'Nur Aini', 'Hendra Wijaya',
  'Fajar Nugroho', 'Lina Marlina', 'Agus Setiawan', 'Putri Ayu', 'Yusuf Hidayat', 'Rina Kartika', 'Dimas Saputra',
  'Wulan Sari', 'Hasan Basri', 'Maya Anggraini', 'Teguh Prasetyo', 'Indah Permata', 'Arif Rahman', 'Sri Wahyuni',
];

// [id, type, location, current stage (1–7), live weight kg]
const RAW = [
  ['C-01', 'Cattle', 'Site A', 7, 438], ['C-07', 'Cattle', 'Site A', 4, 412], ['G-12', 'Goat', 'Site B', 6, 38],
  ['S-03', 'Sheep', 'Site B', 2, 31], ['C-09', 'Cattle', 'Site C', 1, 356], ['G-15', 'Goat', 'Site B', 5, 41],
  ['G-02', 'Goat', 'Site C', 7, 36], ['S-05', 'Sheep', 'Site A', 3, 29],
  ['C-02', 'Cattle', 'Site C', 1, 180], ['C-03', 'Cattle', 'Site A', 7, 215], ['C-04', 'Cattle', 'Site B', 7, 268],
  ['C-05', 'Cattle', 'Site C', 1, 220], ['C-06', 'Cattle', 'Site B', 3, 288], ['C-08', 'Cattle', 'Site B', 7, 282],
  ['C-10', 'Cattle', 'Site A', 5, 298], ['C-11', 'Cattle', 'Site C', 7, 245], ['C-12', 'Cattle', 'Site A', 7, 284],
  ['C-13', 'Cattle', 'Site B', 7, 282], ['C-14', 'Cattle', 'Site C', 7, 311], ['C-15', 'Cattle', 'Site B', 7, 215],
  ['C-16', 'Cattle', 'Site C', 1, 311], ['C-17', 'Cattle', 'Site B', 5, 277], ['C-18', 'Cattle', 'Site C', 7, 309],
  ['C-19', 'Cattle', 'Site B', 6, 245], ['C-20', 'Cattle', 'Site A', 7, 300], ['C-21', 'Cattle', 'Site A', 7, 218],
  ['C-22', 'Cattle', 'Site A', 7, 251], ['C-23', 'Cattle', 'Site B', 7, 312], ['C-24', 'Cattle', 'Site C', 3, 288],
  ['G-01', 'Goat', 'Site A', 7, 29], ['G-03', 'Goat', 'Site B', 1, 36], ['G-04', 'Goat', 'Site A', 7, 34],
  ['G-05', 'Goat', 'Site A', 7, 41], ['G-06', 'Goat', 'Site B', 1, 33], ['G-07', 'Goat', 'Site C', 2, 37],
  ['G-08', 'Goat', 'Site A', 1, 35], ['G-09', 'Goat', 'Site A', 1, 34], ['G-10', 'Goat', 'Site B', 2, 33],
  ['S-01', 'Sheep', 'Site B', 1, 28], ['S-02', 'Sheep', 'Site A', 3, 31], ['S-04', 'Sheep', 'Site B', 3, 35],
  ['S-06', 'Sheep', 'Site B', 1, 34],
];

function fmtTime(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

const MEDIA_LABELS = [
  [['Arrival', 'photo'], ['Health check', 'photo']],
  [['Slaughter', 'video', '00:42'], ['Slaughter', 'photo']],
  [['Skinning', 'photo'], ['Skinning', 'video', '00:18'], ['Skinning', 'photo']],
  [['Separation', 'photo']],
  [['Meat cutting', 'photo'], ['Meat cutting', 'video', '00:24']],
  [['Packing', 'photo'], ['Distribution', 'photo']],
  [['Completed', 'photo']],
];

const COMPLETE_DOCUMENTATION_IDS = new Set(['C-01', 'NS-01', 'BT-01', 'TR-04', 'TC-01']);
const PARTIAL_DEMO_STAGES = { 'C-07': 1, 'BT-03': 6 };

function buildAnimal(row, i) {
  const [id, type, loc, stage, liveWeight] = row;
  const start = 6 * 60 + 30 + (i % 6) * 5; // 06:30 + offset
  const stageTimes = STAGES.map((_, s) => (s + 1 <= stage && !(s + 1 === stage && stage < 7) ? fmtTime(start + 15 + s * 70 + (i % 4) * 3) : null));
  // the current stage (if not completed) has a start time but is still in progress
  const currentStartedAt = stage < 7 ? fmtTime(start + 15 + (stage - 1) * 70 + (i % 4) * 3) : null;
  const shohibul = type === 'Cattle'
    ? (id === 'C-07' ? NAMES.slice(0, 7) : Array.from({ length: 7 }, (_, k) => NAMES[(i * 3 + k) % NAMES.length]))
    : [NAMES[(i * 5 + 1) % NAMES.length]];
  const media = [];
  for (let s = 0; s < stage; s++) {
    const items = s === stage - 1 && stage < 7 ? MEDIA_LABELS[s].slice(0, 1) : MEDIA_LABELS[s];
    const hasDemoPhoto = COMPLETE_DOCUMENTATION_IDS.has(id) || PARTIAL_DEMO_STAGES[id] === s + 1;
    const photos = hasDemoPhoto ? QURBAN_STAGE_PHOTOS[s] : [];
    media.push({
      stage: s + 1,
      time: s + 1 === stage && stage < 7 ? currentStartedAt : stageTimes[s],
      items: [
        ...items.map(([label, kind, duration]) => ({ label, kind, duration })),
        ...photos.map(photo => ({ ...photo, kind: 'photo', demo: true })),
      ],
    });
  }
  const updated = stage < 7 ? currentStartedAt : stageTimes[6];
  return {
    id, type, location: loc, stage, liveWeight,
    carcassWeight: stage >= 4 ? Math.round(liveWeight * 0.573) : null,
    shohibul, stageTimes, currentStartedAt, media, updatedAt: updated,
  };
}

// Pin the design's example animal to the timestamps used in the mockups
const originalAnimals = RAW.map(buildAnimal).map(a => {
  if (a.id === 'C-07') {
    a.stageTimes = ['06:45', '08:02', '09:20', null, null, null, null];
    a.currentStartedAt = '09:58';
    a.updatedAt = '10:31';
    a.media = a.media.map((m, k) => ({ ...m, time: ['06:45', '08:02', '09:20', '09:58'][k] }));
  }
  return { ...a, qurbanLocationId: DEFAULT_QURBAN_LOCATION.id };
});

const DEMO_HERDS = [
  [['Cattle', 'Site A', 7, 362], ['Goat', 'Site B', 5, 38], ['Sheep', 'Site B', 7, 29]],
  [['Cattle', 'Site A', 7, 395], ['Cattle', 'Site A', 2, 350], ['Goat', 'Site B', 6, 41]],
  [['Goat', 'Site A', 3, 39], ['Sheep', 'Site B', 1, 30], ['Sheep', 'Site B', 4, 34], ['Cattle', 'Site A', 7, 388]],
  [['Cattle', 'Site A', 7, 410], ['Sheep', 'Site B', 2, 31], ['Goat', 'Site A', 4, 42]],
];

export const ANIMALS = [
  ...originalAnimals,
  ...QURBAN_LOCATIONS.slice(1).flatMap((location, index) =>
    DEMO_HERDS[index].map((row, i) => {
      const animal = buildAnimal([`${location.code}-0${i + 1}`, ...row], index * 3 + i);
      return { ...animal, qurbanLocationId: location.id };
    }),
  ),
];

export const TYPES = ['Cattle', 'Goat', 'Sheep'];

export const DEMO_ACCOUNT = {
  name: 'Ahmad Fauzi',
  email: 'ahmad.fauzi@gmail.com',
  password: 'quartal123',
  verified: true,
  follows: ['C-07', 'G-12', 'C-01'],
};

const ORIGINAL_DEMO_COUPONS = ['KPN-0311', 'KPN-0457', 'KPN-0458', 'KPN-0459'];

export function demoCouponsFor(location) {
  return location.code
    ? ['01', '02', '03'].map(number => `KPN-${location.code}-${number}`)
    : ORIGINAL_DEMO_COUPONS;
}


export const REFERENCES = [
  { kind: 'Qur’an', ref: 'QS. Al-Kawthar 108:2', text: 'So pray to your Lord and sacrifice.' },
  { kind: 'Qur’an', ref: 'QS. Al-Hajj 22:37', text: 'Their meat will not reach Allah, nor will their blood, but what reaches Him is piety from you.' },
  { kind: 'Hadith', ref: 'HR. At-Tirmidhi', text: 'No deed done by the son of Adam on the Day of Nahr is more beloved to Allah than the sacrifice.' },
];
