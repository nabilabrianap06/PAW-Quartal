import { timingSafeEqual } from 'node:crypto';
import { readAttempts, recordAttempt, setPortalGrant } from './auth-store';
import { authorizePortal, json, localDemoEnabled } from './server-auth';
import { PIN_ATTEMPTS, PIN_LOCK_MS, formatRemainingLockout } from './pin-lockout';

const GRANT_MS = 60 * 60 * 1000;

function pinStatus(state) {
  const until = Number(state?.locked_until || 0);
  const remainingMs = Math.max(0, until - Date.now());
  const attempts = until && !remainingMs ? 0 : state?.attempts || 0;
  return { remainingAttempts: PIN_ATTEMPTS - attempts, remainingMs };
}

export async function portalPin(request, roles, scope) {
  const { session, response } = await authorizePortal(request, roles, false);
  if (response) return response;
  if (request.method === 'GET') return json(pinStatus(await readAttempts(scope, session.email)));
  if (request.method === 'DELETE') {
    await setPortalGrant(session, 0);
    return new Response(null, { status: 204 });
  }

  const admin = scope === 'admin-pin';
  const configured = admin ? process.env.QUARTAL_ADMIN_PIN : process.env.QUARTAL_DEMO_PIN;
  const expected = configured ?? (localDemoEnabled() ? (admin ? '654321' : '123456') : '');
  if (!/^\d{6}$/.test(expected)) return json({ error: 'The portal PIN has not been configured.' }, 503);

  const body = await request.json().catch(() => null);
  const pin = body?.pin;
  if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) return json({ error: 'Enter a 6-digit PIN.' }, 400);
  const correct = timingSafeEqual(Buffer.from(pin), Buffer.from(expected));
  const status = pinStatus(await recordAttempt(scope, session.email, correct, PIN_ATTEMPTS, PIN_LOCK_MS));
  if (status.remainingMs) {
    return json({ ...status, error: 'Too many failed PIN attempts. Try again in ' + formatRemainingLockout(status.remainingMs) + '.' }, 429);
  }
  if (!correct) return json({ ...status, error: 'Incorrect PIN.' }, 403);

  await setPortalGrant(session, Date.now() + GRANT_MS);
  return new Response(null, { status: 204 });
}
