import Link from 'next/link';
import Icon from './Icon';
import { Logo, Placeholder } from './ui';
import { MOSQUE } from '@/lib/data';

const BENEFITS = ['Follow the animals you sponsor', 'Check their progress from My animals', 'See photos added by the committee'];

export default function AuthShell({ children }) {
  return (
    <div className="auth">
      <aside className="auth__brand">
        <Link href="/" aria-label="Back to home"><Logo onDark sub={MOSQUE} /></Link>
        <div className="auth__pitch">
          <h2 className="display">Track your qurban from any device.</h2>
          <ul>
            {BENEFITS.map(b => <li key={b}><span className="auth__check"><Icon name="check" size={16} /></span>{b}</li>)}
          </ul>
        </div>
        <Placeholder label="Illustration / mosque photo" className="auth__image" />
      </aside>
      <main className="auth__main">
        <Link href="/" className="auth__mobile-logo"><Logo sub={MOSQUE} /></Link>
        <div className="auth__form">{children}</div>
      </main>
    </div>
  );
}
