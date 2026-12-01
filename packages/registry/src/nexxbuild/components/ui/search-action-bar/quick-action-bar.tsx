'use client';

import { useState, type FormEvent, type ReactNode, type SVGProps } from 'react';

/* ------------------------------------------------------------------ icons --
 * Original two-tone icons. They read three CSS variables so the active tab can
 * recolour them: --qab-body (main shape), --qab-cut (detail drawn on top of the
 * shape) and --qab-extra (detail drawn beside the shape).
 */
type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" {...props}>
      {children}
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path
        fill="var(--qab-body)"
        d="M17.2 3.6a4.6 4.6 0 0 1 5.6 0l11 8.4a5.6 5.6 0 0 1 2.2 4.5V30a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7V16.500a5.6 5.6 0 0 1 2.2-4.5Z"
      />
      <rect x="18.2" y="22" width="3.6" height="10" rx="1.8" fill="var(--qab-cut)" />
    </Icon>
  );
}

export function ChatIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path
        fill="var(--qab-body)"
        d="M20 4C10.9 4 4 10.8 4 19.500S10.900 35 20 35c.7 0 1.4 0 2.1-.1l-1 2.1c-.5 1 .5 2 1.500 1.500C30.900 34.500 36 27.800 36 19.500 36 10.8 29.1 4 20 4Z"
      />
      <path stroke="var(--qab-cut)" strokeWidth="3.4" strokeLinecap="round" d="M13.500 15.500h13M13.500 23h8" />
    </Icon>
  );
}

export function ActivityIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path
        fill="none"
        stroke="var(--qab-extra)"
        strokeWidth="3.6"
        strokeLinecap="round"
        d="M14 31.500a6 6 0 0 0 12 0"
      />
      <path
        fill="var(--qab-body)"
        d="M20 2.500c-7.2 0-12 5.500-12 12.500v5.2c0 1.200-.4 2.300-1.2 3.300C5.600 25 5 26 5 27.300 5 29.800 7.100 31 9.500 31h21c2.400 0 4.500-1.2 4.500-3.7 0-1.3-.6-2.300-1.8-3.800-.8-1-1.200-2.100-1.200-3.300V15c0-7-4.800-12.500-12-12.500Z"
      />
    </Icon>
  );
}

export function AccountIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="20" cy="11" r="8.500" fill="var(--qab-extra)" />
      <rect x="5" y="23" width="30" height="14" rx="7" fill="var(--qab-body)" />
    </Icon>
  );
}

function SearchIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true" focusable="false" {...props}>
      <circle cx="11" cy="11" r="8" />
      <path d="m17 17 4 4" />
    </svg>
  );
}

/* -------------------------------------------------------------- component -- */

export type QuickActionItem = {
  id: string;
  label: string;
  icon: ReactNode;
};

export const defaultItems: QuickActionItem[] = [
  { id: 'home', label: 'Home', icon: <HomeIcon className="size-full" /> },
  { id: 'chat', label: 'Chat', icon: <ChatIcon className="size-full" /> },
  { id: 'activity', label: 'Activity', icon: <ActivityIcon className="size-full" /> },
  { id: 'account', label: 'Account', icon: <AccountIcon className="size-full" /> },
];

export type QuickActionBarProps = {
  /** Tabs. The first half sits left of the add button, the rest to the right. */
  items?: QuickActionItem[];
  /** Selected tab id (controlled). */
  value?: string;
  /** Selected tab id on first render (uncontrolled). */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  searchPlaceholder?: string;
  /** Called when the person presses Enter in the search field. */
  onSearch?: (query: string) => void;
  onAdd?: () => void;
  addLabel?: string;
  className?: string;
};

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f5f7] dark:focus-visible:ring-lime-300 dark:focus-visible:ring-offset-[#17181b]';

export function QuickActionBar({
  items = defaultItems,
  value,
  defaultValue,
  onValueChange,
  searchPlaceholder = 'Search for actions, people, instruments',
  onSearch,
  onAdd,
  addLabel = 'Create new',
  className = '',
}: QuickActionBarProps) {
  const [inner, setInner] = useState(defaultValue ?? items[0]?.id);
  const [query, setQuery] = useState('');
  const active = value ?? inner;
  const half = Math.ceil(items.length / 2);

  function select(id: string) {
    if (value === undefined) setInner(id);
    onValueChange?.(id);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch?.(query.trim());
  }

  function tab(item: QuickActionItem) {
    const isActive = item.id === active;
    return (
      <li key={item.id} className="flex min-w-0 flex-1 justify-center">
        <button
          type="button"
          onClick={() => select(item.id)}
          aria-current={isActive ? 'page' : undefined}
          className={`group flex min-h-11 w-full flex-col items-center gap-2 rounded-2xl px-0.5 py-1 transition-transform duration-150 ease-out active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 @md:gap-[18px] ${focusRing} ${
            isActive
              ? 'text-neutral-950 [--qab-body:#0a0a0a] [--qab-cut:#ffffff] [--qab-extra:#0a0a0a] dark:text-white dark:[--qab-body:#ffffff] dark:[--qab-cut:#17181b] dark:[--qab-extra:#ffffff]'
              : 'text-[#646a74] [--qab-body:#c5c7ca] [--qab-cut:#74767a] [--qab-extra:#7b7d81] hover:text-neutral-900 dark:text-[#a3a8b1] dark:[--qab-body:#55585e] dark:[--qab-cut:#c4c7cc] dark:[--qab-extra:#9a9da3] dark:hover:text-white'
          }`}
        >
          <span className="size-8 @md:size-10">{item.icon}</span>
          <span title={item.label} className="max-w-full truncate text-[11px] font-medium leading-4 @md:text-[13px]">{item.label}</span>
        </button>
      </li>
    );
  }

  return (
    <div className={`@container w-full max-w-[568px] ${className}`}>
      <div className="rounded-[36px] border-[3px] border-white bg-[#f4f5f7] p-3 shadow-[0_30px_70px_-20px_rgba(15,23,42,0.16),0_8px_24px_-12px_rgba(15,23,42,0.08)] @md:rounded-[52px] @md:p-[21px] dark:border-white/10 dark:bg-[#17181b] dark:shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)]">
        <form role="search" onSubmit={submit}>
          <label className="flex h-13 cursor-text items-center gap-2.5 rounded-full border border-[#e2e4e8] bg-[#eef0f2] px-5 text-[#646a74] focus-within:border-neutral-900 focus-within:ring-1 focus-within:ring-neutral-900 @md:h-16 @md:px-6 dark:border-white/10 dark:bg-white/5 dark:text-[#a3a8b1] dark:focus-within:border-lime-300 dark:focus-within:ring-lime-300">
            <SearchIcon className="size-5 shrink-0" />
            <span className="sr-only">Search</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              enterKeyHint="search"
              className="w-full min-w-0 text-ellipsis bg-transparent text-base text-neutral-900 outline-none placeholder:text-[#646a74] @md:text-[17px] dark:text-white dark:placeholder:text-[#a3a8b1]"
            />
          </label>
        </form>

        <nav aria-label="Main" className="mt-4 pb-1 @md:mt-10 @md:pb-[11px]">
          <ul className="flex items-center justify-center">
            {items.slice(0, half).map(tab)}
            <li className="flex shrink-0 basis-[24%] justify-center @md:basis-[29%]">
              <button
                type="button"
                onClick={onAdd}
                aria-label={addLabel}
                className={`grid h-14 w-full max-w-[122px] place-items-center rounded-full border-2 border-white/70 text-neutral-950 shadow-[0_6px_20px_-8px_rgba(163,230,53,0.75),inset_0_0_10px_rgba(255,255,255,0.65)] transition-[transform,filter] duration-150 ease-out [background:radial-gradient(52%_80%_at_50%_50%,#bdff3d_0%,#c8fb6a_40%,transparent_100%),linear-gradient(90deg,#e4f5a6_0%,#d2fc86_50%,#d3fbb6_100%)] hover:brightness-[1.04] active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 @md:h-[76px] dark:border-white/20 ${focusRing}`}
              >
                <svg viewBox="0 0 24 24" className="size-7 @md:size-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 3.500v17M3.500 12h17" />
                </svg>
              </button>
            </li>
            {items.slice(half).map(tab)}
            {/* An odd number of tabs: fill the empty slot so the add button stays centred. */}
            {items.length % 2 === 1 && <li aria-hidden="true" className="min-w-0 flex-1" />}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export default QuickActionBar;
