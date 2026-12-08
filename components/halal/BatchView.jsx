// Public verification page for one slaughter batch (target of the label QR).
// No hooks: rendered by the server page, and by LocalBatch for inspections
// saved on this device in the demo.
import Link from 'next/link';
import Icon from '../Icon';
import { Chip, IconTile, Placeholder } from '../ui';
import { CertChip, CheckpointResults, DemoNote } from './parts';
import PrintButton from './PrintButton';
import { CHECKPOINTS, KIND_LABEL, VERDICTS, certInfo, fmtDate, julehaValid } from '@/lib/halal-data';

export default function BatchView({ batch: b, rph, local }) {
  const v = VERDICTS[b.verdict];
  const sl = rph.slaughterers.find(s => s.id === b.slaughtererId);
  const applicable = CHECKPOINTS.filter(c => b.results[c.id] !== 'na');
  const passed = applicable.filter(c => b.results[c.id] === 'pass').length;
  const cert = certInfo(rph);
  const unit = rph.kind === 'poultry' ? 'birds' : 'head';

  return (
    <main className="container detail">
      <nav className="crumbs no-print" aria-label="Breadcrumb">
        <Link href="/halal"><Icon name="arrowLeft" size={16} />Halal monitor</Link>
        <span>/</span>
        <Link href={`/halal/rph/${rph.id}`}>{rph.name}</Link>
        <span>/</span>
        <strong>{b.code}</strong>
      </nav>

      <section className={`verdict verdict--${v.tone}`}>
        <span className="verdict__icon"><Icon name={v.icon} size={40} /></span>
        <div className="stack-6 grow">
          <span className="overline">Batch verification · {b.code}</span>
          <h1 className="display">{v.label}</h1>
          <p>{v.desc}</p>
        </div>
        <div className="verdict__meta">
          <span><Icon name="calendar" size={16} />{fmtDate(b.date, { dow: true })} · {b.time} WIB</span>
          <span><Icon name="checkCircle" size={16} />{passed} of {applicable.length} control points passed</span>
          {local && <span><Icon name="info" size={16} />Saved on this device (demo)</span>}
        </div>
      </section>

      <div className="detail__body">
        <section className="card">
          <div className="row row--between wrap gap-8">
            <h2 className="h3">Halal control points</h2>
            <span className="caption muted">Checked on site by {b.inspector}</span>
          </div>
          <CheckpointResults results={b.results} notes={b.notes} />
        </section>

        <aside className="detail__side">
          <section className="card glass">
            <h2 className="h3">Batch details</h2>
            <dl className="dl">
              <div><dt>Batch code</dt><dd>{b.code}</dd></div>
              <div><dt>Slaughterhouse</dt><dd><Link className="link" href={`/halal/rph/${rph.id}`}>{rph.name}</Link></dd></div>
              <div><dt>Location</dt><dd>{rph.city}, {rph.province}</dd></div>
              <div><dt>Type</dt><dd>{KIND_LABEL[rph.kind]}</dd></div>
              <div><dt>Species</dt><dd>{b.species} · {b.heads.toLocaleString('en-US')} {unit}</dd></div>
              {rph.stunning && <div><dt>Stunning</dt><dd>{rph.stunMethod}</dd></div>}
              <div><dt>Inspector</dt><dd>{b.inspector}</dd></div>
            </dl>
          </section>

          {sl && (
            <section className="card glass">
              <h2 className="h3">Slaughterer</h2>
              <div className="row gap-12">
                <IconTile icon="user" size={40} />
                <div className="stack-2 grow">
                  <strong>{sl.name}</strong>
                  <span className="caption muted">Juleha certificate {sl.juleha}</span>
                </div>
                <Chip tone={julehaValid(sl) ? 'success' : 'danger'} icon={julehaValid(sl) ? 'checkCircle' : 'alert'}>{julehaValid(sl) ? 'Valid' : 'Expired'}</Chip>
              </div>
            </section>
          )}

          <section id="evidence" className="card glass">
            <div className="row row--between">
              <h2 className="h3">Evidence</h2>
              <span className="caption muted">{b.evidence.photos} photos{b.evidence.videos ? ` · ${b.evidence.videos} video` : ''}</span>
            </div>
            {b.evidence.demoGroups ? (
              <>
                <p className="caption muted">AI-generated demo photos illustrate the inspection workflow.</p>
                {b.evidence.demoGroups.map(group => (
                  <div key={group.title} className="stack-8">
                    <h3 className="small">{group.title}</h3>
                    <div className="thumbs thumbs--sm">
                      {group.photos.map(photo => (
                        <figure key={photo.url} className="stack-4">
                          <a className="thumb thumb--photo" href={photo.url} target="_blank" rel="noreferrer">
                            <img src={photo.url} alt={photo.label} loading="lazy" />
                          </a>
                          <figcaption className="caption muted">{photo.label} · Demo</figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="thumbs thumbs--sm">
                {b.evidence.paths ? b.evidence.paths.map((path, i) => (
                  <a key={path} className="thumb thumb--photo" href={path} target="_blank" rel="noreferrer">
                    <img src={path} alt={`Inspection evidence ${i + 1}`} loading="lazy" />
                  </a>
                )) : Array.from({ length: Math.min(4, b.evidence.photos + b.evidence.videos) }, (_, i) => (
                  <Placeholder key={i} className="thumb" icon={i === 0 && b.evidence.videos ? 'play' : 'image'} label={['Cut', 'Bleed-out', 'Knife check', 'Label'][i]} />
                ))}
              </div>
            )}
          </section>

          <section className="card glass">
            <h2 className="h3">Site certificate</h2>
            <CertChip info={cert} large />
            {rph.cert
              ? <span className="caption muted">Halal certificate {rph.cert.no}, issued by BPJPH based on the MUI halal fatwa.</span>
              : <span className="caption muted">{rph.application}.</span>}
            <PrintButton />
          </section>
          <DemoNote />
        </aside>
      </div>
    </main>
  );
}
