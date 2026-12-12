'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../Icon';
import { Alert, Avatar, Chip } from '../ui';
import { PinScreen, PortalRoleGate, TopBar, lockPortal } from './shared';
import { ROLES, getAccountRole, notifySessionChange } from '@/lib/session';

const ROLE_TONE = {
  donor: 'neutral',
  panit: 'primary',
  acara: 'accent',
  inspector: 'success',
  admin: 'warning',
};

const ASSIGNABLE_ROLES = Object.keys(ROLES);

export default function AdminApp() {
  return (
    <PortalRoleGate requiredRole="admin" portalName="Admin Control Panel">
      {(session) => <AdminWorkflow currentAdmin={session} />}
    </PortalRoleGate>
  );
}

function AdminWorkflow({ currentAdmin }) {
  const [unlocked, setUnlocked] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [notice, setNotice] = useState(null);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!unlocked) return;
    const controller = new AbortController();
    async function loadAccounts() {
      try {
        const response = await fetch('/api/admin/accounts', { signal: controller.signal, cache: 'no-store' });
        const data = await response.json();
        if (response.status === 401 || response.status === 403) {
          setUnlocked(false);
          notifySessionChange();
        }
        if (!response.ok) throw new Error(data.error);
        if (!controller.signal.aborted) setAccounts(data.accounts);
      } catch (error) {
        if (!controller.signal.aborted) setNotice({ tone: 'danger', title: 'Could not load accounts', body: error.message });
      }
    }
    loadAccounts();
    return () => controller.abort();
  }, [unlocked]);

  const handleUnlock = useCallback(() => setUnlocked(true), []);

  async function handleLock() {
    if (!await lockPortal('/api/admin-pin')) return;
    setUnlocked(false);
    setAccounts([]);
    setNotice(null);
  }

  async function handleRoleChange(targetAccount, nextRole) {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetAccount.email, role: nextRole }),
      });
      const data = await response.json();
      if (response.status === 401 || response.status === 403) {
        setUnlocked(false);
        setAccounts([]);
        notifySessionChange();
      }
      if (!response.ok) throw new Error(data.error);
      setAccounts(list => list.map(account => account.email === data.account.email ? data.account : account));
      setNotice({
        tone: 'success',
        title: 'Role updated',
        body: data.account.name + ' is now assigned as ' + ROLES[data.account.role] + '.',
      });
    } catch (error) {
      setNotice({ tone: 'danger', title: 'Could not update role', body: error.message });
    } finally {
      setSaving(false);
    }
  }

  const counts = useMemo(() => {
    const base = { all: accounts.length, donor: 0, panit: 0, acara: 0, inspector: 0, admin: 0 };
    for (const acc of accounts) {
      const r = getAccountRole(acc);
      base[r] = (base[r] || 0) + 1;
    }
    return base;
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts
      .filter(acc => {
        const r = getAccountRole(acc);
        if (roleFilter !== 'all' && r !== roleFilter) return false;
        if (!q) return true;
        return acc.name.toLowerCase().includes(q) || acc.email.toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [accounts, query, roleFilter]);

  if (!unlocked) {
    return (
      <PinScreen
        portal="Admin Control Panel"
        endpoint="/api/admin-pin"
        heading="Enter admin PIN"
        description="Use the separate 6-digit administrator PIN."
        locationName="System Administration"
        onSuccess={handleUnlock}
      />
    );
  }

  return (
    <main className="container stack-24" style={{ paddingBlock: '24px 64px', maxWidth: 920 }}>
      <div className="card stack-18">
        <TopBar title="Admin Dashboard" locationName="Role & Access Management" onExit={handleLock} />

        <div className="row row--between gap-12" style={{ flexWrap: 'wrap' }}>
          <div className="stack-4">
            <span className="overline">Administrator Console</span>
            <h1 className="h2">Account &amp; Role Management</h1>
            <p className="small muted">
              Signed in as <strong>{currentAdmin.name}</strong> ({currentAdmin.email}). Confirm who owns each account before assigning a staff role.
            </p>
          </div>
          <Link href="/dashboard" className="btn btn--secondary">
            <Icon name="arrowLeft" size={16} />My animals
          </Link>
        </div>

        {notice && (
          <Alert tone={notice.tone} title={notice.title}>
            {notice.body}
          </Alert>
        )}

        <div className="chips-select" role="tablist" aria-label="Filter accounts by role">
          <button
            type="button"
            className={`stage-opt ${roleFilter === 'all' ? 'is-selected' : ''}`}
            onClick={() => setRoleFilter('all')}
          >
            All ({counts.all})
          </button>
          {ASSIGNABLE_ROLES.map(r => (
            <button
              key={r}
              type="button"
              className={`stage-opt ${roleFilter === r ? 'is-selected' : ''}`}
              onClick={() => setRoleFilter(r)}
            >
              {ROLES[r]} ({counts[r] || 0})
            </button>
          ))}
        </div>

        <label className="input" style={{ height: 44, minHeight: 44 }}>
          <Icon name="search" size={18} />
          <input
            placeholder="Search accounts by name or email…"
            aria-label="Search accounts by name or email"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>

        <div className="stack-12">
          {filtered.length === 0 ? (
            <p className="small muted center" style={{ paddingBlock: 24 }}>
              No accounts match your current filter.
            </p>
          ) : (
            filtered.map(acc => {
              const role = getAccountRole(acc);
              const isSelf = acc.email.toLowerCase() === currentAdmin.email.toLowerCase();

              return (
                <div
                  key={acc.email}
                  className="card row row--between gap-12"
                  style={{ flexWrap: 'wrap', padding: 16 }}
                >
                  <div className="row gap-12 grow">
                    <Avatar name={acc.name} />
                    <div className="stack-4">
                      <div className="row gap-8" style={{ flexWrap: 'wrap' }}>
                        <strong>{acc.name}</strong>
                        {isSelf && <Chip tone="primary">You</Chip>}
                        <Chip tone={ROLE_TONE[role] || 'neutral'}>{ROLES[role] || 'Donor'}</Chip>
                      </div>
                      <span className="caption muted">{acc.email}</span>
                    </div>
                  </div>

                  <div className="row gap-8">
                    <label className="select" aria-label={`Assign role for ${acc.name}`}>
                      <select
                        value={role}
                        disabled={isSelf || saving}
                        onChange={e => handleRoleChange(acc, e.target.value)}
                      >
                        {ASSIGNABLE_ROLES.map(r => (
                          <option key={r} value={r}>
                            {ROLES[r]}
                          </option>
                        ))}
                      </select>
                      <Icon name="chevronDown" size={16} />
                    </label>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
