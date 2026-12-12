import { DEFAULT_QURBAN_LOCATION, findQurbanLocation } from '@/lib/data';
import { authorizePortal } from '@/lib/server-auth';
import { redeemCoupon } from '@/lib/coupons';

export async function POST(request) {
  const { response } = await authorizePortal(request, ['acara']);
  if (response) return response;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id.trim().toUpperCase() : '';
  if (!id || id.length > 100) {
    return Response.json({ error: 'Enter a coupon ID up to 100 characters.' }, { status: 400 });
  }

  const location = findQurbanLocation(body.location ?? DEFAULT_QURBAN_LOCATION.id);
  if (!location) return Response.json({ error: 'Select a valid Qurban location.' }, { status: 400 });

  return Response.json(await redeemCoupon(id, location));
}
