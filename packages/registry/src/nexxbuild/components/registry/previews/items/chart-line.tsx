'use client';
import { LineChart, type LinePoint } from '../../../ui/charts/line-chart';

// Sample numbers for the preview only: replace them with your own.
const DAY = 86_400_000;
const end = Date.UTC(2026, 11, 3);
const make = (days: number): LinePoint[] => Array.from({ length: days }, (_, i) => ({ date: end - (days - 1 - i) * DAY, value: Math.round(110 + 45 * Math.sin(i / 2.3) + 25 * Math.sin(i / 5.1) + i * 0.4) }));

export default function Preview() {
  return (
    <div className="w-full rounded-2xl bg-white px-5 py-6 text-neutral-900 dark:bg-[#0b0b0e] dark:text-neutral-100">
      <LineChart ranges={{ '7D': make(7), '28D': make(28), '90D': make(90) }} defaultRange="28D" />
    </div>
  );
}
