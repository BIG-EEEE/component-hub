'use client';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'hub:saved';
const EVENT = 'hub:saved-change';

const read = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
};

/** The visitor's saved components. Kept in this browser only: nothing is sent anywhere. */
export function useSaved() {
  const [saved, setSaved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setSaved(read());
    sync(); setReady(true);
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);
  const toggle = useCallback((slug: string) => {
    const cur = read();
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked: the click does nothing */ }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { saved, ready, toggle, has: (slug: string) => saved.includes(slug) };
}
