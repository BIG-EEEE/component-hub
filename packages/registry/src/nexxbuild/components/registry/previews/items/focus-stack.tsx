'use client';
import { FocusStack } from '../../../ui/focus-stack/focus-stack';

// A checklist that rolls on by itself. Hover to pause, click a step or use the arrow keys to choose one.
export default function Preview() {
  return (
    <div className="grid w-full place-items-center rounded-2xl bg-[#eeece8] px-4 py-6 dark:bg-[#0b0b0e]">
      <FocusStack className="max-w-[460px]" />
    </div>
  );
}
