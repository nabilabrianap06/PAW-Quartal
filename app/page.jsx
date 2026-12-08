import Link from 'next/link';
import QurbanLocations from '@/components/QurbanLocations';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import StatsBento from '@/components/StatsBento';
import AnimalExplorer from '@/components/AnimalExplorer';
import Icon from '@/components/Icon';
import SeasonBanner from '@/components/SeasonBanner';
import { Chip } from '@/components/ui';
import { DEFAULT_QURBAN_LOCATION, EVENT, findQurbanLocation } from '@/lib/data';
import { getAnimals, summarizeAnimals } from '@/lib/repository';

export default async function HomePage({ searchParams }) {
  const { location: locationId, season } = await searchParams;
  const location = findQurbanLocation(locationId) ?? DEFAULT_QURBAN_LOCATION;
  const animals = await getAnimals(location.id);
  const stats = summarizeAnimals(animals);
  const latest = animals.map(a => a.updatedAt).sort().at(-1);

  return (
    <div className="page page--home">
      <Navbar active="tracking" location={location} />
      <main>
        <section className="hero container">
          <div className="hero__text">
            <h1 className="display">Track qurban and verify halal inspections</h1>
            <p className="lead">Follow animal processing at one of five Qurban demo locations, or look up a slaughterhouse inspection in Halal Monitor.</p>
            <div className="row gap-12 wrap">
              <a href="#qurban-locations" className="btn btn--primary btn--lg"><Icon name="search" size={20} />Track Qurban animals</a>
              <Link href="/halal#verify" className="btn btn--secondary btn--lg"><Icon name="shield" size={20} />Verify a halal inspection</Link>
            </div>
          </div>
          <div id="qurban-locations" className="stack-16">
            <QurbanLocations location={location} path="/" hash="#qurban-locations" season={typeof season === 'string' ? season : undefined} />
            <Chip tone="success" dot large>{EVENT} · {location.name}</Chip>
          </div>
          <StatsBento stats={stats} />
        </section>

        <SeasonBanner />
        <AnimalExplorer key={location.id} animals={animals} updatedAt={latest} location={location} />

        <section id="about" className="container section">
          <Link href="/about" className="link">About Quartal and the team <Icon name="arrowRight" size={16} /></Link>
        </section>
      </main>
      <Footer location={location} />
    </div>
  );
}
