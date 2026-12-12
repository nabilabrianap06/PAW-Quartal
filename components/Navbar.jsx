'use client';
import Link from 'next/link';
import { useState } from 'react';
import Icon from './Icon';
import { Avatar, Logo } from './ui';
import { DEFAULT_QURBAN_LOCATION, qurbanLocationHref } from '@/lib/data';
import { useSession } from '@/lib/useSession';
import { ROLES, clearSession, getAccountRole } from '@/lib/session';

const PORTAL_BY_ROLE = {
  inspector: { key: 'portal', href: '/halal/inspeksi', label: 'Inspector portal' },
  panit: { key: 'portal', href: '/panit', label: 'Field portal' },
  acara: { key: 'portal', href: '/acara', label: 'Event scanner' },
  admin: { key: 'admin', href: '/admin', label: 'Admin panel' },
};

export default function Navbar({ active = 'tracking', location = DEFAULT_QURBAN_LOCATION }) {
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  const role = session ? getAccountRole(session) : null;
  const portalLink = role ? PORTAL_BY_ROLE[role] : null;

  const links = [
    { key: 'tracking', href: qurbanLocationHref('/', location, '#animals'), label: 'Qurban tracking' },
    { key: 'halal', href: '/halal', label: 'Halal monitor' },
    { key: 'about', href: '/about', label: 'About' },
  ];
  if (session) links.push({ key: 'mine', href: '/dashboard', label: 'My animals' });
  if (portalLink) links.push(portalLink);

  return (
    <header className="nav">
      <div className="nav__inner container">
        <Link href="/" className="nav__brand" aria-label="Quartal home">
          <Logo sub="Qurban Digital" />
        </Link>

        <nav className={`nav__links ${open ? 'is-open' : ''}`} aria-label="Main">
          {links.map(l => (
            <Link key={l.key} href={l.href} className={`nav__link ${active === l.key ? 'is-active' : ''}`} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="nav__actions">
          {session ? (
            <div className="account">
              <button className="account__btn" onClick={() => setMenu(m => !m)} aria-expanded={menu}>
                <Avatar name={session.name} />
                <span className="account__name">{session.name}</span>
                <Icon name="chevronDown" size={16} />
              </button>
              {menu && (
                <div className="account__menu" role="menu">
                  <span className="caption muted" style={{ display: 'block', padding: '6px 12px' }}>
                    Role: <strong>{ROLES[role] || 'Donor'}</strong>
                  </span>
                  {portalLink && (
                    <Link href={portalLink.href} role="menuitem" onClick={() => setMenu(false)}>
                      {portalLink.label}
                    </Link>
                  )}
                  <Link href="/dashboard" role="menuitem" onClick={() => setMenu(false)}>My animals</Link>
                  <button role="menuitem" onClick={async () => {
                    if (await clearSession()) window.location.href = '/';
                    else window.alert('Could not log out. Try again.');
                  }}>
                    <Icon name="logout" size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : session === null ? (
            <>
              <Link href="/login" className="btn btn--ghost">Log in</Link>
              <Link href="/register" className="btn btn--primary">Register</Link>
            </>
          ) : (
            <span className="nav__placeholder" />
          )}
          <button className="nav__toggle" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">
            <Icon name={open ? 'x' : 'menu'} size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}
