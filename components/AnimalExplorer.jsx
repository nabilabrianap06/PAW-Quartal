'use client';
import { useMemo, useState } from 'react';
import Icon from './Icon';
import AnimalCard from './AnimalCard';
import { STAGES, TYPES } from '@/lib/data';

const PAGE = 8;

function Select({ label, value, onChange, options }) {
  return (
    <label className="select">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{label}: All</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Icon name="chevronDown" size={18} />
    </label>
  );
}

export default function AnimalExplorer({ animals, updatedAt, location }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [stage, setStage] = useState('');
  const [loc, setLoc] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const locations = useMemo(() => Array.from(new Set(animals.map(a => a.location))).sort(), [animals]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return animals.filter(a =>
      (!term || a.id.toLowerCase().includes(term) || a.shohibul.some(n => n.toLowerCase().includes(term))) &&
      (!type || a.type === type) &&
      (!stage || String(a.stage) === stage) &&
      (!loc || a.location === loc));
  }, [animals, q, type, stage, loc]);

  const reset = () => { setQ(''); setType(''); setStage(''); setLoc(''); setLimit(PAGE); };
  const shown = filtered.slice(0, limit);

  return (
    <section id="animals" className="section container">
      <div className="list-head">
        <div>
          <h2 className="h2">All qurban animals</h2>
          <p className="muted">{animals.length} animals registered at {location.name}</p>
        </div>
        <span className="meta"><Icon name="refresh" size={14} />Last updated {updatedAt} WIB</span>
      </div>

      <div className="filters">
        <label className="input input--search">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Search by animal ID or donor name"
            value={q}
            onChange={e => { setQ(e.target.value); setLimit(PAGE); }}
            aria-label="Search by animal ID or donor name"
          />
        </label>
        <Select label="Type" value={type} onChange={v => { setType(v); setLimit(PAGE); }} options={TYPES.map(t => ({ value: t, label: t }))} />
        <Select label="Stage" value={stage} onChange={v => { setStage(v); setLimit(PAGE); }} options={STAGES.map((s, i) => ({ value: String(i + 1), label: `${i + 1} · ${s}` }))} />
        <Select label="Work area" value={loc} onChange={v => { setLoc(v); setLimit(PAGE); }} options={locations.map(l => ({ value: l, label: l }))} />
        <button className="btn btn--ghost" onClick={reset}><Icon name="refresh" size={18} />Reset</button>
      </div>

      {shown.length ? (
        <div className="grid4">
          {shown.map(a => <AnimalCard key={a.id} animal={a} />)}
        </div>
      ) : (
        <div className="empty">
          <Icon name="search" size={28} />
          <strong>No animals match your filters</strong>
          <span className="muted">Try another ID or donor name, or reset the filters.</span>
          <button className="btn btn--secondary" onClick={reset}>Reset filters</button>
        </div>
      )}

      <div className="load-more">
        {limit < filtered.length && (
          <button className="btn btn--secondary" onClick={() => setLimit(l => l + PAGE)}>Load more animals</button>
        )}
        <span className="caption muted">Showing {shown.length} of {filtered.length}</span>
      </div>
    </section>
  );
}
