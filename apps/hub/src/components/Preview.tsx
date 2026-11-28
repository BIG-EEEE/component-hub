'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { previews } from '@hub/registry/previews';
import { bySlug } from '@hub/registry';

/** Mounts a ported component only when it scrolls into view, so a grid of 40 live demos stays light. */
export function Preview({ slug, className = '' }: { slug: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  /** easyui demos receive their catalog entry as a prop; some read its id. */
  const meta = useMemo(() => {
    const c = bySlug(slug);
    return { id: slug, name: c?.title ?? slug, tagline: c?.description ?? '', description: c?.description ?? '', category: 'Motion', badges: [] as string[], cliCommand: '', createdAt: '' };
  }, [slug]);
  const Cmp = useMemo<ComponentType<any> | null>(() => {
    const load = previews[slug]; if (!load) return null;
    return dynamic(load, { ssr: false, loading: () => <Skeleton /> });
  }, [slug]);
  return (
    <div ref={host} className={'relative size-full ' + className} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
      {seen && Cmp ? <Cmp component={meta} isHovered={hovered} isInViewport /> : <Skeleton />}
    </div>
  );
}

function Skeleton() {
  return <div className="absolute inset-0 grid place-items-center"><div className="h-10 w-28 animate-pulse rounded-xl bg-surface-hover" /></div>;
}
