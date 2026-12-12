import { listAccounts, updateRole } from '@/lib/auth-store';
import { authorizePortal, json, normalizeEmail } from '@/lib/server-auth';
import { ROLES } from '@/lib/session';

export async function GET(request) {
  const { response } = await authorizePortal(request, ['admin']);
  if (response) return response;
  return json({ accounts: await listAccounts() });
}

export async function PATCH(request) {
  const { session, response } = await authorizePortal(request, ['admin']);
  if (response) return response;
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const role = body?.role;
  if (!email || typeof role !== 'string' || !Object.hasOwn(ROLES, role)) {
    return json({ error: 'Select a valid account and role.' }, 400);
  }
  if (email === session.email) return json({ error: 'You cannot change your own role.' }, 403);
  const account = await updateRole(session, email, role);
  if (!account) return json({ error: 'The account or your active admin access is no longer available.' }, 409);
  return json({ account });
}
