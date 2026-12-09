import { timingSafeEqual } from 'node:crypto';

function matchPin(configured, submitted) {
  return /^\d{6}$/.test(configured) && /^\d{6}$/.test(submitted)
    && timingSafeEqual(Buffer.from(configured), Buffer.from(submitted));
}

export function validCommitteePin(request) {
  const configured = process.env.QUARTAL_DEMO_PIN ?? (process.env.VERCEL ? '' : '123456');
  const submitted = request.headers.get('x-committee-pin') || '';
  return matchPin(configured, submitted);
}

export function validAdminPin(request) {
  const configured = process.env.QUARTAL_ADMIN_PIN ?? (process.env.VERCEL ? '' : '654321');
  const submitted = request.headers.get('x-admin-pin') || '';
  return matchPin(configured, submitted);
}