import { DEMO_PIN } from '@/lib/data';
import { redeemCoupon } from '@/lib/local-db';

export async function POST(request) {
  if (request.headers.get('x-committee-pin') !== DEMO_PIN.acara) {
    return Response.json({ error: 'Incorrect committee PIN.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id.trim().toUpperCase() : '';
  if (!id || id.length > 100) {
    return Response.json({ error: 'Enter a coupon ID up to 100 characters.' }, { status: 400 });
  }

  return Response.json(redeemCoupon(id));
}
