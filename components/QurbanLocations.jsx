import Link from 'next/link';
import { QURBAN_LOCATIONS, qurbanLocationHref } from '@/lib/data';

export default function QurbanLocations({ location, path, season, hash = '' }) {
  return (
    <nav className="qurban-locations stack-8" aria-label="Qurban location">
      <div className="row gap-8 wrap">
        <strong className="small">Qurban location</strong>
        <span className="caption muted">Demo data</span>
      </div>
      <div className="row gap-8 wrap">
        {QURBAN_LOCATIONS.map(site => {
          const href = qurbanLocationHref(path, site);
          const withSeason = season ? `${href}${href.includes('?') ? '&' : '?'}season=${encodeURIComponent(season)}` : href;
          const active = site.id === location.id;
          return (
            <Link key={site.id} href={withSeason + hash} aria-current={active ? 'page' : undefined}
              className={`btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`}>
              {site.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
