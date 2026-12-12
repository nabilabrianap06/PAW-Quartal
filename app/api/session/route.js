import {
  authenticate, currentSession, endSession, json, normalizeEmail, publicAccount, sameOriginError, startSession,
} from '@/lib/server-auth';

export async function GET() {
  return json({ account: publicAccount(await currentSession()) });
}

export async function POST(request) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const password = body?.password;
  if (!email || typeof password !== 'string' || !password || password.length > 256) {
    return json({ error: 'Incorrect email or password.' }, 401);
  }
  const { account, locked } = await authenticate(email, password);
  if (locked) return json({ error: 'Too many sign-in attempts. Try again in 15 minutes.' }, 429);
  if (!account) return json({ error: 'Incorrect email or password.' }, 401);
  await startSession(request, account);
  return json({ account: publicAccount(account) });
}

export async function DELETE(request) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  await endSession(request);
  return new Response(null, { status: 204 });
}
