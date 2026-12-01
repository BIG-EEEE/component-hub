// <NexxIcon name="home" size={24} />  Renders one of the 300 NexxBuild icons. Colour comes from currentColor.
import { icons } from './nexx-icons-data';

const byName = new Map(icons.map((i) => [i.name, i]));

export function NexxIcon({ name, size = 24, strokeWidth = 1.75, className, title }: { name: string; size?: number; strokeWidth?: number; className?: string; title?: string }) {
  const icon = byName.get(name);
  if (!icon) return null;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {icon.paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
