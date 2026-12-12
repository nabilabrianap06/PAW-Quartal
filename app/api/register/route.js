import { createAccount } from '@/lib/auth-store';
import { isStrongEnough } from '@/lib/session';
import { hashPassword, json, normalizeEmail, reservedEmail, sameOriginError, startSession } from '@/lib/server-auth';

export async function POST(request) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body?.email);
  const password = body?.password;
  if (!name || name.length > 100 || !email || typeof password !== 'string' || password.length > 256 || !isStrongEnough(password)) {
    return json({ error: 'Enter a valid name, email and password.' }, 400);
  }
  const account = !reservedEmail(email) && await createAccount(email, name, await hashPassword(password), 'donor');
  if (!account) return json({ error: 'This email is unavailable. Try logging in or use another address.' }, 409);
  await startSession(request, account);
  return json({ account }, 201);
}
