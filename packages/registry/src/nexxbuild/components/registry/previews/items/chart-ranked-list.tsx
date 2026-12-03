'use client';
import { RankedList } from '../../../ui/charts/ranked-list';

// Sample numbers for the preview only: replace them with your own. Each row can carry a logo or a flag: pass `image` (a URL) or `icon` (any element).
const logo = (name: string) => `/logos/sources/${name}.svg`;

const DirectIcon = (
  <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="#737373" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.5 4.43" />
    <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07l1.33-1.33" />
  </svg>
);

export default function Preview() {
  return (
    <div className="w-full rounded-2xl bg-white px-5 py-6 text-neutral-900 dark:bg-[#0b0b0e] dark:text-neutral-100">
      <RankedList
        maxHeight={300}
        color="#257de0"
        rows={[
          { label: 'Google', value: 1245, image: logo('google') },
          { label: 'Direct', value: 688, icon: <span className="grid size-6 place-items-center rounded-md bg-white ring-1 ring-black/10">{DirectIcon}</span> },
          { label: 'GitHub', value: 295, image: logo('github') },
          { label: 'ChatGPT', value: 229, image: logo('chatgpt') },
          { label: 'X', value: 164, image: logo('x') },
          { label: 'LinkedIn', value: 131, image: logo('linkedin') },
          { label: 'Perplexity', value: 115, image: logo('perplexity') },
          { label: 'Reddit', value: 92, image: logo('reddit') },
          { label: 'Bing', value: 71, image: logo('bing') },
        ]}
      />
    </div>
  );
}
