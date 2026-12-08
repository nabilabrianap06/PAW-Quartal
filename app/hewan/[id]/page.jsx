import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Icon from '@/components/Icon';
import FollowButton from '@/components/FollowButton';
import StageTimeline from '@/components/StageTimeline';
import { Avatar, Chip, IconTile, Placeholder, stageTone } from '@/components/ui';
import { findQurbanLocation, LOCATIONS, qurbanLocationHref, STAGES } from '@/lib/data';
import { getAnimal, getAnimals } from '@/lib/repository';
import { getQurbanHalalCheck } from '@/lib/halal-repository';
import { CheckpointResults } from '@/components/halal/parts';

export const revalidate = 60;

export async function generateStaticParams() {
  const animals = await getAnimals();
  return animals.map(a => ({ id: a.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Animal ${id}` };
}

export default async function AnimalDetailPage({ params }) {
  const { id } = await params;
  const a = await getAnimal(id);
  if (!a) notFound();
  const halal = await getQurbanHalalCheck(a);

  const location = findQurbanLocation(a.qurbanLocationId);
  const area = LOCATIONS[a.location];
  const photoGroups = a.media.map(group => ({ ...group, items: group.items.filter(item => item.url) }))
    .filter(group => group.items.length);
  const hasDemoPhotos = photoGroups.some(group => group.items.some(item => item.demo));
  const photoCount = photoGroups.reduce((count, group) => count + group.items.length, 0);

  return (
    <div className="page page--tint">
      <Navbar active="tracking" location={location} />
      <main className="container detail">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href={qurbanLocationHref('/', location, '#animals')}><Icon name="arrowLeft" size={16} />All animals</Link>
          <span>/</span>
          <strong>{a.id}</strong>
        </nav>

        <header className="detail__head">
          <div className="detail__title">
            <div className="row gap-8 wrap">
              <Chip>{a.type}</Chip>
              <Chip>Demo data</Chip>
              <Chip tone={stageTone(a.stage)} dot>Stage {a.stage} · {STAGES[a.stage - 1]}</Chip>
              {a.stage < 7 && <Chip tone="success" dot>Live</Chip>}
            </div>
            <h1 className="display">Animal {a.id}</h1>
            <span className="meta lg"><Icon name="mapPin" size={16} />{area.label} · {location.name}</span>
          </div>
          <FollowButton animalId={a.id} />
        </header>

        <section className="card glass timeline-card">
          <div className="row row--between wrap gap-8">
            <h2 className="h3">Processing timeline</h2>
            <span className="muted small">
              {a.stage >= 7 ? `All 7 stages completed · ${a.stageTimes[6]} WIB` : `Stage ${a.stage} of 7 · started ${a.currentStartedAt} WIB`}
            </span>
          </div>
          <StageTimeline stage={a.stage} times={a.stageTimes} />
        </section>

        <div className="detail__body">
          <section className="card docs">
            <div className="row row--between wrap gap-12">
              <div>
                <h2 className="h3">Documentation</h2>
                <p className="muted small">Photos by the field committee{hasDemoPhotos ? ' and labeled AI-generated demo images' : ''}</p>
              </div>
            </div>
            <hr />
            {photoGroups.length === 0 && (
              location.code
                ? <Placeholder className="thumb" label="Demo photo placeholder" />
                : <p className="small muted">No photos have been uploaded yet.</p>
            )}
            {photoGroups.map(m => (
              <div key={m.stage} className="docs__group">
                <div className="row gap-10">
                  <span className="num-badge">{m.stage}</span>
                  <strong>{STAGES[m.stage - 1]}</strong>
                  <span className="caption muted">· {m.time} WIB</span>
                  <span className="spacer" />
                  <span className="caption muted">{m.items.length} {m.items.length === 1 ? 'file' : 'files'}</span>
                </div>
                <div className="thumbs">
                  {m.items.map(it => (
                    <figure key={it.url} className="stack-4">
                      <a className="thumb thumb--photo" href={it.url} target="_blank" rel="noreferrer">
                        <img src={it.url} alt={it.demo ? it.label : `${STAGES[m.stage - 1]} photo of animal ${a.id}`} loading="lazy" />
                      </a>
                      {it.demo && <figcaption className="caption muted">{it.label} · Demo</figcaption>}
                    </figure>
                  ))}
                </div>
              </div>
            ))}
            {photoCount > 0 && <span className="caption muted">{photoCount} {photoCount === 1 ? 'photo' : 'photos'} in total</span>}
          </section>

          <aside className="detail__side">
            <section className="card glass">
              <h2 className="h3">Animal profile</h2>
              <div className="weights">
                <div className="weight"><span className="caption">Live weight</span><strong>{a.liveWeight} kg</strong></div>
                <div className="weight weight--carcass"><span className="caption">Carcass weight</span><strong>{a.carcassWeight ? `${a.carcassWeight} kg` : '—'}</strong></div>
              </div>
              <span className="caption muted">
                {a.carcassWeight ? `Carcass ≈ ${Math.round((a.carcassWeight / a.liveWeight) * 100)}% of live weight` : 'Carcass weight is recorded after meat/bone separation'}
              </span>
              <dl className="dl">
                <div><dt>Animal ID</dt><dd>{a.id}</dd></div>
                <div><dt>Type</dt><dd>{a.type}</dd></div>
                <div><dt>Slaughter location</dt><dd>{a.location}</dd></div>
              </dl>
            </section>

            <section className="card glass">
              <div className="row row--between">
                <h2 className="h3">Halal slaughter check</h2>
                {halal ? <Chip tone="success" icon="shield">{location.code ? 'Demo check' : 'Verified'}</Chip> : <Chip icon="clock">Pending</Chip>}
              </div>
              {halal ? (
                <>
                  <span className="caption muted">{location.code
                      ? `Demo check at ${halal.time} WIB`
                      : `Checked at ${halal.time} WIB · slaughtered by ${halal.slaughterer.name} (Juleha ${halal.slaughterer.juleha})`}</span>
                  <CheckpointResults results={halal.results} compact />
                </>
              ) : (
                <span className="small muted">The 10 halal control points are checked when this animal reaches Stage 2 · Slaughtering.</span>
              )}
              <Link href="/halal#checklist" className="link small">About the checklist <Icon name="arrowRight" size={14} /></Link>
            </section>

            <section className="card glass">
              <div className="row row--between">
                <h2 className="h3">Shohibul qurban</h2>
                <Chip>{a.shohibul.length} {a.shohibul.length === 1 ? 'name' : 'names'}</Chip>
              </div>
              <ul className="names">
                {a.shohibul.map(n => <li key={n}><Avatar name={n} size={28} />{n}</li>)}
              </ul>
            </section>

            <section className="card glass">
              <h2 className="h3">Location</h2>
              {location.code ? (
                <p className="small muted">{location.name} · Fictional demo location</p>
              ) : (
                <a className="linkrow" href={area.maps} target="_blank" rel="noreferrer">
                  <IconTile icon="mapPin" size={40} />
                  <span><strong>Slaughter location</strong><span className="caption muted">Open in Google Maps</span></span>
                  <Icon name="external" size={18} />
                </a>
              )}
            </section>
          </aside>
        </div>
      </main>
      <Footer location={location} />
    </div>
  );
}
