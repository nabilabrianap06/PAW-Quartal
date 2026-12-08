import Link from 'next/link';
import Icon from './Icon';
import { Chip, Placeholder, StageProgress } from './ui';
import { STAGES } from '@/lib/data';

export default function AnimalCard({ animal: a }) {
  const donor = a.shohibul.length > 1 ? `${a.shohibul.length} shohibul` : a.shohibul[0];
  const fullDemo = a.media.length === STAGES.length && a.media.every(group => group.items.some(item => item.demo));
  return (
    <Link href={`/hewan/${a.id}`} className="acard" aria-label={`Animal ${a.id}, stage ${a.stage} of 7`}>
      <Placeholder label={`${a.type} photo`} className="acard__photo" />
      <div className="acard__body">
        <div className="row row--between">
          <span className="acard__id">{a.id}</span>
          <Chip>{a.type}</Chip>
        </div>
        <span className="meta"><Icon name="mapPin" size={14} />{a.location} · {donor}</span>
        {fullDemo && <span className="caption text-success">Demo photos for all seven stages</span>}
        <div className="acard__progress">
          <div className="row row--between">
            <span className={`acard__stage ${a.stage >= 7 ? 'is-done' : ''}`}>{STAGES[a.stage - 1]}</span>
            <span className="caption muted">Stage {a.stage}/7</span>
          </div>
          <StageProgress stage={a.stage} />
        </div>
        <div className="acard__foot">
          <span className="meta subtle"><Icon name="clock" size={14} />Updated {a.updatedAt} WIB</span>
          <Icon name="arrowRight" size={16} className="acard__arrow" />
        </div>
      </div>
    </Link>
  );
}
