'use client';
import { WireGlobe } from '../../../ui/WireGlobe';

export default function Preview() {
  return (
    <div className="flex h-[260px] w-full flex-col items-center justify-center gap-3 p-4">
      <div className="relative h-full w-full max-w-[420px]">
        <WireGlobe />
      </div>
      <span className="font-mono text-[11px] text-text-muted">Move your pointer across it</span>
    </div>
  );
}
