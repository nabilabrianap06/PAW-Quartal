const photo = (file, label) => ({ url: `/demo/qurban/${file}.webp`, label });

export const QURBAN_STAGE_PHOTOS = [
  [photo('arrival', 'Cattle in the arrival pen')],
  [photo('slaughter-prep', 'Equipment prepared for slaughter')],
  [photo('skinning-station', 'Skinning station prepared behind a screen')],
  [photo('separation', 'Separate containers for meat and bones')],
  [photo('portioning', 'Portion weighed at the cutting station')],
  [photo('packing', 'Volunteers packing parcels'), photo('distribution', 'Volunteer handing over a parcel')],
  [photo('completed', 'Cleaned station after distribution')],
];

export function halalDemoEvidence(kind) {
  const [arrival, preparation, processing, separation, portioning, packing, completion] = QURBAN_STAGE_PHOTOS;
  return [
    {
      title: 'Before slaughter',
      photos: [...(kind === 'poultry' ? [photo('poultry-intake', 'Poultry at the receiving station')] : arrival), ...preparation],
    },
    {
      title: 'Slaughter and processing checks',
      photos: kind === 'poultry' ? [...processing, ...separation] : [...processing, ...separation, ...portioning],
    },
    {
      title: 'Packing and closeout',
      photos: [packing[0], ...completion],
    },
  ];
}
