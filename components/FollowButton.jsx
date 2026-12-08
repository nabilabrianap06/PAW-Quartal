'use client';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import Icon from './Icon';
import { useSession } from '@/lib/useSession';
import { getFollows, onSessionChange, setFollow } from '@/lib/session';

export default function FollowButton({ animalId }) {
  const session = useSession();
  const following = useSyncExternalStore(
    onSessionChange,
    () => Boolean(session && getFollows(session.email).includes(animalId)),
    () => false,
  );

  if (session === undefined) return null;
  if (!session) {
    return (
      <div className="follow-actions">
        <Link href={`/login?next=/hewan/${animalId}`} className="btn btn--secondary btn--lg">
          <Icon name="user" size={20} />Log in to follow
        </Link>
      </div>
    );
  }

  return (
    <div className="follow-actions">
      <button type="button" className={`btn btn--lg ${following ? 'btn--secondary' : 'btn--primary'}`}
        onClick={() => setFollow(session.email, animalId, !following)}>
        <Icon name={following ? 'check' : 'folder'} size={20} />{following ? 'Unfollow animal' : 'Follow animal'}
      </button>
      {following && <Link href="/dashboard" className="link small">View in My animals <Icon name="arrowRight" size={16} /></Link>}
    </div>
  );
}
