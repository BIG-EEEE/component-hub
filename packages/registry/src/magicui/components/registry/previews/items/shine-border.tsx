// hand-written demo (the upstream demo needs shadcn button, card and input, which this project does not use)
'use client';
import { ShineBorder } from '../../../ui/shine-border';

export default function ShineBorderDemo() {
  return (
    <div className="relative flex h-[200px] w-[320px] items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
      <span className="text-[26px] font-semibold tracking-tight text-text-primary">Shine Border</span>
      <ShineBorder shineColor={['#3B82F6', '#A78BFA', '#22D3EE']} />
    </div>
  );
}
