'use client';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

export function CopyButton({ text, label = 'Copy', className = '' }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1400); }}
      className={'press inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-[12px] text-text-secondary hover:border-border-hover hover:text-text-primary ' + className}
      aria-label={label}>
      {done ? <Check size={14} strokeWidth={1.8} /> : <Copy size={14} strokeWidth={1.6} />}{done ? 'Copied' : label}
    </button>
  );
}
