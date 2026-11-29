'use client';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

/** `iconOnly` shows just the copy icon (it becomes a check when copied); the label stays as the accessible name and the tooltip. */
export function CopyButton({ text, label = 'Copy', className = '', iconOnly = false }: { text: string; label?: string; className?: string; iconOnly?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1400); }}
      className={'press inline-flex items-center rounded-lg border border-border bg-surface text-[12px] text-text-secondary hover:border-border-hover hover:text-text-primary ' + (iconOnly ? 'size-9 justify-center ' : 'h-8 gap-1.5 px-2.5 ') + className}
      aria-label={done ? 'Copied' : label} title={iconOnly ? (done ? 'Copied' : label) : undefined}>
      {done ? <Check size={iconOnly ? 16 : 14} strokeWidth={1.8} /> : <Copy size={iconOnly ? 16 : 14} strokeWidth={1.6} />}{!iconOnly && (done ? 'Copied' : label)}
    </button>
  );
}
