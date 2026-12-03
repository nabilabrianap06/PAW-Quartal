// Read-only fallback for results saved in this browser by the original demo.
const KEY = 'quartal.inspections';

export function listInspections() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function findInspection(code) {
  const c = String(code).trim().toUpperCase();
  return listInspections().find(b => b.code === c) || null;
}
