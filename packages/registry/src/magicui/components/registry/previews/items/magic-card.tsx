// hand-written demo (the upstream demo needs shadcn button, card and input, which this project does not use)
'use client';
import { MagicCard } from '../../../ui/magic-card';

export default function MagicCardDemo() {
  return (
    <MagicCard className="flex h-[200px] w-[320px] items-center justify-center rounded-xl border border-border bg-surface">
      <span className="text-[26px] font-semibold tracking-tight text-text-primary">Magic Card</span>
    </MagicCard>
  );
}
