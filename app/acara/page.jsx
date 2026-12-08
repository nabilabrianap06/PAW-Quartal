import AcaraApp from '@/components/portal/AcaraApp';
import QurbanLocations from '@/components/QurbanLocations';
import { DEFAULT_QURBAN_LOCATION, findQurbanLocation } from '@/lib/data';

export const metadata = { title: 'Event & Consumption Scanner' };

export default async function Page({ searchParams }) {
  const { location: locationId } = await searchParams;
  const location = findQurbanLocation(locationId) ?? DEFAULT_QURBAN_LOCATION;
  return (
    <>
      <div className="container qurban-locations--portal">
        <QurbanLocations location={location} path="/acara" />
      </div>
      <AcaraApp key={location.id} location={location} />
    </>
  );
}
