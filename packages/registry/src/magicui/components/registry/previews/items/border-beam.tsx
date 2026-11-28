// hand-written demo (the upstream demo needs shadcn button, card and input, which this project does not use)
'use client';
import { BorderBeam } from '../../../ui/border-beam';

export default function BorderBeamDemo() {
  return (
    <div className="relative flex h-[200px] w-[320px] flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
      <span className="text-[26px] font-semibold tracking-tight text-text-primary">Border Beam</span>
      <BorderBeam duration={6} size={120} />
    </div>
  );
}
