import { validCommitteePin } from '@/lib/committee-pin';

export function POST(request) {
  return new Response(null, { status: validCommitteePin(request) ? 204 : 403 });
}
