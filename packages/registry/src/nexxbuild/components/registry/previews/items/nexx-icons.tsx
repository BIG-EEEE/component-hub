'use client';
import { NexxIcon } from '../../../ui/icons/nexx-icon';

const SAMPLE = ['home', 'search', 'bell', 'heart', 'cart', 'mail', 'rocket', 'shield-check', 'code', 'chart-line', 'camera', 'sun', 'lock', 'truck', 'globe', 'sparkles', 'terminal', 'wallet', 'map-pin', 'calendar', 'cloud', 'key', 'star', 'trophy'];

export default function Preview() {
  return (
    <div className="grid w-[320px] grid-cols-8 gap-3 p-4 text-text-secondary">
      {SAMPLE.map((n) => <NexxIcon key={n} name={n} size={22} />)}
    </div>
  );
}
