'use client';
import { MorphShape } from '../../../ui/MorphShape';

export default function Preview() {
  return (
    <div className="flex h-[240px] w-full flex-col items-center justify-center gap-3 p-4">
      <div className="relative h-full w-full max-w-[420px]">
        <MorphShape />
      </div>
      <span className="font-mono text-[11px] text-text-muted">Circle, star, blob</span>
    </div>
  );
}
