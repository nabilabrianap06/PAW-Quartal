import InspectorApp from '@/components/portal/InspectorApp';
import { SLAUGHTERHOUSES, certInfo } from '@/lib/halal-data';
import { getRecentInspections } from '@/lib/inspection-repository';

export const metadata = { title: 'Halal Inspector Portal' };

export const dynamic = 'force-dynamic';

export default async function InspectorPage() {
  const rphs = SLAUGHTERHOUSES.map(r => ({ ...r, certInfo: certInfo(r) }));
  return <InspectorApp rphs={rphs} recentInspections={await getRecentInspections()} />;
}
