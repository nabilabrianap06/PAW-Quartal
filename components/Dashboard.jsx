'use client';
import Link from 'next/link';
import Icon from './Icon';
import { Avatar, Chip, IconTile, Placeholder, StageProgress, stageTone } from './ui';
import { findQurbanLocation, STAGES } from '@/lib/data';
import { useSession } from '@/lib/useSession';
import { clearSession, getFollows } from '@/lib/session';

export default function Dashboard({ animals }) {
  const session = useSession();

  if (session === undefined) return <main className="container dash"><div className="dash__loading" /></main>;

  if (!session) {
    return (
      <main className="container dash">
        <div className="card empty">
          <IconTile icon="lock" size={56} />
          <h1 className="h2">Log in to see your animals</h1>
          <p className="muted">Log in to view the animals you follow on this browser.</p>
          <div className="row gap-12">
            <Link href="/login?next=/dashboard" className="btn btn--primary">Log in</Link>
            <Link href="/register" className="btn btn--secondary">Register</Link>
          </div>
        </div>
      </main>
    );
  }

  const followed = getFollows(session.email).map(id => animals.find(a => a.id === id)).filter(Boolean);
  const first = session.name.split(' ')[0];

  return (
    <main className="container dash">
      <header className="dash__head">
        <div className="stack-8">
          <h1 className="h1">Assalamu’alaikum, {first}</h1>
          <p className="muted lead-sm">See the latest recorded stage for the animals you follow on this browser.</p>
        </div>
      </header>

      <div className="dash__body">
        <section className="stack-16">
          <div className="row row--between">
            <h2 className="h3">Followed animals ({followed.length})</h2>
            <Link href="/#animals" className="link small">Browse all animals <Icon name="arrowRight" size={16} /></Link>
          </div>
          {followed.length === 0 && (
            <div className="card empty">
              <Icon name="folder" size={28} />
              <strong>You’re not following any animals yet</strong>
              <span className="muted">Open an animal’s page and press “Follow animal”.</span>
              <Link href="/#animals" className="btn btn--secondary">Browse animals</Link>
            </div>
          )}
          {followed.map(a => (
            <article key={a.id} className="frow">
              <Placeholder className="frow__photo" />
              <div className="frow__info">
                <div className="row gap-8 wrap">
                  <strong className="h3">{a.id}</strong>
                  <Chip>{a.type}</Chip>
                  <Chip tone={stageTone(a.stage)} dot>Stage {a.stage} · {STAGES[a.stage - 1]}</Chip>
                </div>
                <span className="caption muted">{findQurbanLocation(a.qurbanLocationId).name} · {a.location} · last update {a.updatedAt} WIB</span>
                <StageProgress stage={a.stage} height={8} />
              </div>
              <div className="frow__actions">
                <Link href={`/hewan/${a.id}`} className="btn btn--secondary btn--sm">View details <Icon name="chevronRight" size={16} /></Link>
              </div>
            </article>
          ))}
        </section>

        <aside className="stack-24">
          <section className="card">
            <div className="row gap-14">
              <Avatar name={session.name} size={48} />
              <div className="stack-2">
                <strong>{session.name}</strong>
                <span className="caption muted">{session.email}</span>
              </div>
            </div>
            <hr />
            <button className="btn btn--secondary btn--block" onClick={async () => {
              if (await clearSession()) window.location.href = '/';
              else window.alert('Could not log out. Try again.');
            }}>
              <Icon name="logout" size={18} />Log out
            </button>
          </section>
          <section className="card card--soft">
            <span className="tile tile--white" style={{ width: 36, height: 36 }}><Icon name="folder" size={18} /></span>
            <strong className="text-primary-dark">Follow another animal</strong>
            <p className="small text-primary-dark">Open any animal’s page and press “Follow animal” to add it here.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
