import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Icon from '@/components/Icon';
import { Alert, Chip, IconTile } from '@/components/ui';
import { CertChip, ComplianceRing, DemoNote, TrendBars, VerdictChip } from '@/components/halal/parts';
import { CHECKPOINT_BY_ID, KIND_LABEL, SEVERITY, addDays, fmtDate, julehaValid, relDay, todayIso } from '@/lib/halal-data';
import { getBatches, getFindings, getSlaughterhouse, getSlaughterhouses } from '@/lib/halal-repository';

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getSlaughterhouses()).map(r => ({ id: r.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const r = await getSlaughterhouse(id);
  return { title: r ? r.name : 'Slaughterhouse' };
}

export default async function RphPage({ params }) {
  const { id } = await params;
  const r = await getSlaughterhouse(id);
  if (!r) notFound();
  const [batches, findings] = await Promise.all([getBatches({ rphId: r.id }), getFindings({ rphId: r.id })]);
  const documentedBatch = batches.find(batch => batch.evidence.demoGroups);
  const open = findings.filter(f => f.status === 'open');
  const closed = findings.filter(f => f.status === 'closed').slice(0, 4);
  const unit = r.kind === 'poultry' ? 'birds' : 'animals';
  const today = todayIso();
  const certExpires = r.cert ? addDays(today, r.cert.expiresOffset) : null;
  const certIssued = r.cert ? addDays(today, r.cert.issuedOffset) : null;

  return (
    <div className="page page--tint">
      <Navbar active="halal" />
      <main className="container detail">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/halal#sites"><Icon name="arrowLeft" size={16} />All slaughterhouses</Link>
          <span>/</span>
          <strong>{r.name}</strong>
        </nav>

        <header className="detail__head">
          <div className="detail__title">
            <div className="row gap-8 wrap">
              <Chip>{KIND_LABEL[r.kind]}</Chip>
              <CertChip info={r.certInfo} />
              <Chip>{r.owner}</Chip>
            </div>
            <h1 className="display">{r.name}</h1>
            {documentedBatch && (
              <Link className="link small" href={`/halal/batch/${documentedBatch.code}#evidence`}>
                View batch with demo photos <Icon name="arrowRight" size={16} />
              </Link>
            )}
            <span className="meta lg"><Icon name="mapPin" size={16} />{r.city}, {r.province} · {r.capacity}</span>
          </div>
          <Link href={`/halal/inspeksi?rph=${r.id}`} className="btn btn--primary btn--lg"><Icon name="clipboard" size={20} />Inspect a batch</Link>
        </header>

        {r.suspended && (
          <Alert tone="danger" title={`Slaughter suspended since ${fmtDate(addDays(today, r.suspended.sinceOffset))}`}>{r.suspended.reason}</Alert>
        )}
        {r.certInfo.status === 'expiring' && (
          <Alert tone="warning" title={`Halal certificate expires on ${fmtDate(certExpires)}`}>Renewal should be submitted to BPJPH now so monitoring is not interrupted.</Alert>
        )}

        <section className="card glass score-card">
          <ComplianceRing score={r.score} tone={r.scoreTone.tone} size={132} stroke={12} label={r.scoreTone.label} />
          <div className="score-card__kpis">
            <Kpi label="Batches, 30 days" value={r.batches30} />
            <Kpi label={`${unit[0].toUpperCase()}${unit.slice(1)} slaughtered`} value={r.heads30.toLocaleString('en-US')} />
            <Kpi label="Clean batches" value={`${r.verifiedRate ?? '—'}%`} />
            <Kpi label="Open findings" value={open.length} warn={open.length > 0} />
          </div>
          <div className="score-card__trend">
            <div className="row row--between"><strong className="small">Daily batch score</strong><span className="caption muted">last 14 days</span></div>
            <TrendBars series={r.series} height={96} />
            <div className="row gap-16 wrap caption">
              <span className="legend is-verified">verified</span><span className="legend is-finding">finding</span><span className="legend is-rejected">rejected</span><span className="legend is-empty">no batch</span>
            </div>
          </div>
        </section>

        <div className="detail__body">
          <div className="stack-24">
            <section className="card">
              <div className="row row--between wrap gap-8">
                <h2 className="h3">Control point performance</h2>
                <span className="caption muted">Pass rate per point, last 30 days</span>
              </div>
              <ul className="cpbars">
                {r.cpStats.map(s => {
                  const cp = CHECKPOINT_BY_ID[s.id];
                  const pct = s.rate == null ? null : Math.round(s.rate * 1000) / 10;
                  return (
                    <li key={s.id}>
                      <span className="cpbars__label"><Icon name={cp.icon} size={16} />{cp.no}. {cp.short}</span>
                      {pct == null ? <span className="caption muted">Not applicable (no stunning)</span> : (
                        <span className="cpbars__bar"><span className={pct < 100 ? (cp.severity === 'critical' ? 'is-bad' : 'is-warn') : ''} style={{ width: `${pct}%` }} /></span>
                      )}
                      <span className={`cpbars__val ${s.fails ? 'is-fail' : ''}`}>{pct == null ? '' : s.fails ? `${s.fails} fail` : '100%'}</span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="card table-card">
              <div className="row row--between wrap gap-8 table-card__head">
                <h2 className="h3">Batch history</h2>
                <span className="caption muted">{batches.length} batches · newest first</span>
              </div>
              <table className="table">
                <thead><tr><th>Batch</th><th>When</th><th>Animals</th><th>Slaughterer</th><th>Verdict</th></tr></thead>
                <tbody>
                  {batches.slice(0, 12).map(b => (
                    <tr key={b.code}>
                      <td><Link className="link" href={`/halal/batch/${b.code}`}>{b.code}</Link></td>
                      <td className="muted">{fmtDate(b.date, { year: false })} · {b.time}</td>
                      <td className="muted">{b.heads.toLocaleString('en-US')} {b.species.toLowerCase()}</td>
                      <td className="muted">{r.slaughterers.find(s => s.id === b.slaughtererId)?.name}</td>
                      <td><VerdictChip verdict={b.verdict} /></td>
                    </tr>
                  ))}
                  {batches.length === 0 && <tr><td colSpan={5} className="muted">No batches recorded in the last 30 days.</td></tr>}
                </tbody>
              </table>
            </section>
          </div>

          <aside className="detail__side">
            <section className="card glass">
              <div className="row row--between"><h2 className="h3">Findings</h2><Chip tone={open.length ? 'warning' : 'success'}>{open.length} open</Chip></div>
              {open.length === 0 && closed.length === 0 && <span className="small muted">No findings in the last 30 days.</span>}
              {[...open, ...closed].map(f => {
                const cp = CHECKPOINT_BY_ID[f.cpId];
                return (
                  <article key={f.id} className={`finding finding--${f.status}`}>
                    <div className="row gap-8 wrap">
                      <Chip tone={SEVERITY[f.severity].tone}>{SEVERITY[f.severity].label}</Chip>
                      <Chip tone={f.status === 'open' ? 'warning' : 'success'} icon={f.status === 'open' ? 'clock' : 'check'}>{f.status === 'open' ? 'Open' : 'Closed'}</Chip>
                    </div>
                    <strong className="small">CP {cp.no} · {cp.title}</strong>
                    <span className="small muted">{f.note}</span>
                    {f.corrective && <span className="caption finding__fix"><Icon name="checkCircle" size={14} />{f.corrective}</span>}
                    <span className="caption subtle">
                      <Link className="link" href={`/halal/batch/${f.batchCode}`}>{f.batchCode}</Link> · {relDay(f.date)}{f.status === 'open' && f.severity !== 'critical' ? ` · fix due ${fmtDate(f.due, { year: false })}` : ''}
                    </span>
                  </article>
                );
              })}
            </section>

            <section className="card glass">
              <h2 className="h3">Halal certificate</h2>
              <CertChip info={r.certInfo} large />
              {r.cert ? (
                <dl className="dl">
                  <div><dt>Number</dt><dd>{r.cert.no}</dd></div>
                  <div><dt>Issued by</dt><dd>BPJPH</dd></div>
                  <div><dt>Issued</dt><dd>{fmtDate(certIssued)}</dd></div>
                  <div><dt>Valid until</dt><dd>{fmtDate(certExpires)}</dd></div>
                  <div><dt>Halal supervisor</dt><dd>{r.supervisor}</dd></div>
                </dl>
              ) : (
                <dl className="dl">
                  <div><dt>Status</dt><dd>{r.application}</dd></div>
                  <div><dt>Halal supervisor</dt><dd>{r.supervisor}</dd></div>
                </dl>
              )}
            </section>

            <section className="card glass">
              <div className="row row--between"><h2 className="h3">Slaughterers (Juleha)</h2><Chip>{r.slaughterers.length}</Chip></div>
              <ul className="names">
                {r.slaughterers.map(s => (
                  <li key={s.id}>
                    <IconTile icon="user" size={32} tone={julehaValid(s) ? 'primary' : 'danger'} />
                    <span className="stack-2 grow"><strong className="small">{s.name}</strong><span className="caption muted">{s.juleha}</span></span>
                    <Chip tone={julehaValid(s) ? (s.expiresOffset <= 60 ? 'warning' : 'success') : 'danger'}>
                      {julehaValid(s) ? (s.expiresOffset <= 60 ? `${s.expiresOffset}d left` : 'Valid') : 'Expired · off roster'}
                    </Chip>
                  </li>
                ))}
              </ul>
              {r.stunning && <span className="caption muted">Stunning method: {r.stunMethod}</span>}
            </section>
            <DemoNote />
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Kpi({ label, value, warn }) {
  return (
    <div className={`kpi ${warn ? 'is-warn' : ''}`}>
      <span className="caption muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
