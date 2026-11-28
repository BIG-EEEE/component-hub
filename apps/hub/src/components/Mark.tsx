// The product mark: a simple monogram built from the name's first letter, drawn in ink.
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="1" y="1" width="22" height="22" rx="7" fill="var(--accent)" />
      <path d="M8 8.5h8M8 12h5M8 15.5h8" stroke="var(--on-accent)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
