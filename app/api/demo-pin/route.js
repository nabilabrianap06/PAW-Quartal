import { validCommitteePin } from '@/lib/committee-pin';
import {
  formatRemainingLockout,
  getPinLockoutStatus,
  recordFailedPinAttempt,
  resetPinAttempts,
} from '@/lib/pin-lockout';

function getClientIdentifiers(request) {
  const scope = request.headers.get('x-portal-scope') || 'portal';
  const email = (request.headers.get('x-account-email') || 'anonymous').toLowerCase().trim();
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'local-ip';
  return {
    scope,
    emailKey: `email:${email}`,
    ipKey: `ip:${ip}`,
  };
}

export function POST(request) {
  const { scope, emailKey, ipKey } = getClientIdentifiers(request);

  const emailStatus = getPinLockoutStatus(scope, emailKey);
  const ipStatus = getPinLockoutStatus(scope, ipKey);

  if (emailStatus.locked || ipStatus.locked) {
    const remainingMs = Math.max(emailStatus.remainingMs, ipStatus.remainingMs);
    return Response.json(
      {
        error: `Too many failed PIN attempts. Try again in ${formatRemainingLockout(remainingMs)}.`,
        remainingMs,
      },
      { status: 429 },
    );
  }

  if (validCommitteePin(request)) {
    resetPinAttempts(scope, emailKey);
    resetPinAttempts(scope, ipKey);
    return new Response(null, { status: 204 });
  }

  const nextEmail = recordFailedPinAttempt(scope, emailKey);
  const nextIp = recordFailedPinAttempt(scope, ipKey);
  const locked = nextEmail.locked || nextIp.locked;
  const remainingAttempts = Math.min(nextEmail.remainingAttempts, nextIp.remainingAttempts);
  const remainingMs = Math.max(nextEmail.remainingMs, nextIp.remainingMs);

  if (locked) {
    return Response.json(
      {
        error: `Too many wrong attempts (4/4). Locked for ${formatRemainingLockout(remainingMs)}.`,
        remainingAttempts: 0,
        remainingMs,
      },
      { status: 429 },
    );
  }

  return Response.json(
    {
      error: `Incorrect PIN. ${remainingAttempts} attempt${remainingAttempts === 1 ? '' : 's'} left before 2-hour lockout.`,
      remainingAttempts,
      remainingMs: 0,
    },
    { status: 403 },
  );
}