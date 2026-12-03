'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from './Icon';
import { getSeason } from '@/lib/hijri';

// Tells visitors which mode Quartal is in, based on today's Hijri date.
// Rendered after mount so the ISR-cached page always shows the current date.
// Add ?season=qurban | prep | halal to the URL to preview another mode.
export default function SeasonBanner() {
  const [s, setS] = useState(null);
  useEffect(() => {
    const season = getSeason();
    const force = new URLSearchParams(window.location.search).get('season');
    if (['qurban', 'prep', 'halal'].includes(force)) season.mode = force;
    setS(season);
  }, []);

  if (!s) return <div className="season season--placeholder container" aria-hidden="true" />;

  const date = s.hijri?.label;
  const eid = s.eid ? `Idul Adha ${s.eid.year} H in ${s.eid.days} days` : null;

  if (s.mode === 'qurban') {
    return (
      <div className="container">
        <div className="season season--qurban">
          <span className="season__icon"><Icon name="moon" size={20} /></span>
          <div className="stack-2 grow">
            <strong>Qurban season is live{date ? ` · ${date}` : ''}</strong>
            <span className="small">Animals are being slaughtered and tracked now. Halal monitoring continues for every slaughterhouse.</span>
          </div>
          <a href="#animals" className="btn btn--light">Track animals <Icon name="arrowRight" size={16} /></a>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className={`season season--${s.mode}`}>
        <span className="season__icon"><Icon name={s.mode === 'prep' ? 'calendar' : 'shield'} size={20} /></span>
        <div className="stack-2 grow">
          <strong>{s.mode === 'prep' ? 'Qurban preparation' : 'Halal Monitoring mode'}{date ? ` · ${date}` : ''}</strong>
          <span className="small">
            {s.mode === 'prep'
              ? `${eid}. Animal intake and shohibul registration are open; slaughterhouse monitoring continues.`
              : `Outside qurban season, Quartal checks that partner slaughterhouses keep every batch halal.${eid ? ` ${eid}.` : ''}`}
          </span>
        </div>
        <Link href="/halal" className="btn btn--light">Open halal monitor <Icon name="arrowRight" size={16} /></Link>
      </div>
    </div>
  );
}
