import { catalog } from './catalog.generated';
import type { CatalogItem } from './types';
export { catalog };
export type { CatalogItem };

export const sources = [
  { id: 'easyui', label: 'easyui', live: true },
  { id: 'magicui', label: 'Magic UI', live: false },
  { id: '21st', label: '21st picks', live: false },
  { id: 'refs', label: 'Refs (marked)', live: false },
] as const;

export const countBySource = (id: string) => catalog.filter((c) => c.source === id).length;
export const categories = () => {
  const m = new Map<string, number>();
  catalog.forEach((c) => m.set(c.category, (m.get(c.category) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
};
export const bySlug = (slug: string) => catalog.find((c) => c.slug === slug);
