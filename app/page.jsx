import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import StatsBento from '@/components/StatsBento';
import AnimalExplorer from '@/components/AnimalExplorer';
import Icon from '@/components/Icon';
import SeasonBanner from '@/components/SeasonBanner';
import { Chip, IconTile } from '@/components/ui';
import { EVENT, MOSQUE, REFERENCES } from '@/lib/data';
import { getAnimals, getStats } from '@/lib/repository';

export const revalidate = 60; // ISR: refresh data at most every 60 s (US-02)

const FEATURES = [
  ['activity', 'Live 7-stage tracking', 'Arrival to Completed, each stage time-stamped.'],
  ['camera', 'Documented evidence', 'Photos added by the field committee.'],
  ['bell', 'Instant notifications', 'Get a browser push when your animal moves on.'],
  ['shield', 'Halal check on every slaughter', 'The same 10-point checklist our Halal Monitor uses for slaughterhouses all year.'],
];

export default async function HomePage() {
  const [animals, stats] = await Promise.all([getAnimals(), getStats()]);
  const latest = animals.map(a => a.updatedAt).sort().at(-1);

  return (
    <div className="page page--home">
      <Navbar active="tracking" />
      <main>
        <SeasonBanner />
        <section className="hero container">
          <div className="hero__text">
            <Chip tone="success" dot large>Live · {EVENT} · {MOSQUE}</Chip>
            <h1 className="display">Every qurban, tracked from arrival to distribution.</h1>
            <p className="lead">Follow each sacrificial animal through 7 processing stages with updates and photos from the field committee.</p>
            <div className="row gap-12 wrap">
              <Link href="#animals" className="btn btn--primary btn--lg"><Icon name="search" size={20} />Find an animal</Link>
              <Link href="#about" className="btn btn--secondary btn--lg">How it works</Link>
            </div>
          </div>
          <StatsBento stats={stats} />
        </section>

        <AnimalExplorer animals={animals} updatedAt={latest} />

        <section id="about" className="about">
          <div className="container about__grid">
            <div className="about__text">
              <span className="overline text-primary">About Quartal</span>
              <h2 className="h1">Transparent qurban, from the field to your screen</h2>
              <p className="muted">Quartal replaces scattered WhatsApp updates and paper checklists with a single live record for every animal, so shohibul qurban can verify that slaughter and distribution follow Islamic guidelines.</p>
              <ul className="features">
                {FEATURES.map(([icon, title, desc]) => (
                  <li key={title}>
                    <IconTile icon={icon} size={44} solid />
                    <div>
                      <strong>{title}</strong>
                      <span className="muted">{desc}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="refs">
              {REFERENCES.map(r => (
                <figure key={r.ref} className="card ref">
                  <div className="row gap-10">
                    <IconTile icon="book" size={32} tone="accent" />
                    <span className="overline text-accent">{r.kind}</span>
                  </div>
                  <blockquote>“{r.text}”</blockquote>
                  <figcaption>{r.ref}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
