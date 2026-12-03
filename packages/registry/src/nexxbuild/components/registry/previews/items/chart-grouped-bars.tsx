'use client';
import { GroupedBars, type BarGroup } from '../../../ui/charts/grouped-bars';

// Sample numbers for the preview only: replace them with your own.
const DAY = 86_400_000;
const start = Date.UTC(2026, 10, 6);
const fmt = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const daily: BarGroup[] = Array.from({ length: 7 }, (_, i) => {
  const v = 90 + ((i * 37) % 60);
  return { label: fmt(start + i * DAY), axisLabel: new Date(start + i * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), values: [v, Math.round(v * 1.18), Math.round(v * 2.6)] };
});
const weekly: BarGroup[] = ['6 Nov', '13 Nov', '20 Nov', '27 Nov'].map((d, i) => ({ label: `Week of ${d}`, axisLabel: d, values: [610 + i * 40, 720 + i * 55, 1650 + i * 140] }));

export default function Preview() {
  return (
    <div className="w-full rounded-2xl bg-white px-5 py-6 text-neutral-900 dark:bg-[#0b0b0e] dark:text-neutral-100">
      <GroupedBars
        ranges={{ '7D': daily, '28D': weekly }}
        defaultRange="28D"
        series={[{ name: 'Visitors', color: '#257de0' }, { name: 'Sessions', color: '#d4690f' }, { name: 'Page views', color: '#1f8f63' }]}
      />
    </div>
  );
}
