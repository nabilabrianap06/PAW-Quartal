import { timingSafeEqual } from 'node:crypto';

export function validCommitteePin(request) {
  const configured = process.env.QUARTAL_DEMO_PIN ?? (process.env.VERCEL ? '' : '123456');
  const submitted = request.headers.get('x-committee-pin') || '';
  return /^\d{6}$/.test(configured) && /^\d{6}$/.test(submitted)
    && timingSafeEqual(Buffer.from(configured), Buffer.from(submitted));
}
