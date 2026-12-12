'use client';
import { useEffect, useState } from 'react';
import { onSessionChange } from './session';

export function useSession() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    let pending;
    async function update() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      try {
        const response = await fetch('/api/session', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Could not load the session.');
        const { account } = await response.json();
        if (!controller.signal.aborted) setSession(account);
      } catch {
        if (!controller.signal.aborted) setSession(null);
      }
    }
    update();
    const unsubscribe = onSessionChange(update);
    window.addEventListener('focus', update);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', update);
      pending?.abort();
    };
  }, []);
  return session;
}
