'use client';
import { SeoGauge } from '../../../ui/charts/seo-gauge';

export default function Preview() {
  return (
    <div className="grid w-full place-items-center rounded-2xl bg-white px-5 py-8 text-neutral-900 dark:bg-[#0b0b0e] dark:text-neutral-100">
      <SeoGauge score={55} detail="7 high, 0 medium, 3 low findings" />
    </div>
  );
}
