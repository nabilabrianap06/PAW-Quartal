import Link from 'next/link';
import { Logo } from './ui';
import { DEFAULT_QURBAN_LOCATION, qurbanLocationHref } from '@/lib/data';

const columns = location => [
  ['Explore', [['Qurban tracking', qurbanLocationHref('/', location, '#animals')], ['About', '/about'], ['User guide', '/guide']]],
  ['Account', [['Log in', '/login'], ['Register', '/register'], ['My animals', '/dashboard']]],
  ['Halal monitor', [['Slaughterhouses', '/halal#sites'], ['Verify a batch', '/halal#verify'], ['What we check', '/halal#checklist']]],
  ['Committee', [['Field portal (/panit)', qurbanLocationHref('/panit', location)], ['Event scanner (/acara)', qurbanLocationHref('/acara', location)], ['Inspector portal', '/halal/inspeksi'], ['Admin dashboard (/admin)', '/admin']]],
];

export default function Footer({ location = DEFAULT_QURBAN_LOCATION }) {
  return (
    <footer className="footer">
      <div className="footer__fade" aria-hidden="true" />
      <div className="footer__body">
        <div className="container">
          <div className="footer__top">
            <div className="footer__brand">
              <Logo onDark sub="Qurban Digital" />
              <p>Qurban tracking across demo locations during Idul Adha, and year-round halal monitoring for partner slaughterhouses.</p>
            </div>
            <div className="footer__cols">
              {columns(location).map(([title, items]) => (
                <div key={title} className="footer__col">
                  <span className="overline">{title}</span>
                  {items.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
                </div>
              ))}
            </div>
          </div>
          <div className="footer__bottom">
            <span>© 2026 Quartal</span>
          </div>
        </div>
      </div>
    </footer>
  );
}