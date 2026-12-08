import PanitApp from '@/components/portal/PanitApp';
import QurbanLocations from '@/components/QurbanLocations';
import { DEFAULT_QURBAN_LOCATION, findQurbanLocation } from '@/lib/data';
import { getAnimals } from '@/lib/repository';

export const metadata = { title: 'Field Committee Portal' };

export default async function Page({ searchParams }) {
  const { location: locationId } = await searchParams;
  const location = findQurbanLocation(locationId) ?? DEFAULT_QURBAN_LOCATION;
  const animals = await getAnimals(location.id);
  return (
    <>
      <div className="container qurban-locations--portal">
        <QurbanLocations location={location} path="/panit" />
      </div>
      <PanitApp key={location.id} location={location} animals={animals} />
    </>
  );
}
