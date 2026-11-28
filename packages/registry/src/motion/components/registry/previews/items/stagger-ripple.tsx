'use client';
import { StaggerRipple } from '../../../ui/StaggerRipple';

export default function Preview() {
  return (
    <div className="flex h-[220px] w-full flex-col items-center justify-center gap-3 p-4">
      <div className="relative h-full w-full max-w-[420px]">
        <StaggerRipple />
      </div>
      <span className="font-mono text-[11px] text-text-muted">Hover or tap the dots</span>
    </div>
  );
}
