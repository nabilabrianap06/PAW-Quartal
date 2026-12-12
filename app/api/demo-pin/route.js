import { portalPin } from '@/lib/portal-pin';

function handle(request) {
  return portalPin(request, ['panit', 'acara', 'inspector'], 'committee-pin');
}

export { handle as GET, handle as POST, handle as DELETE };
