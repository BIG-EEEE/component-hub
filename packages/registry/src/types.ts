export type CatalogItem = {
  slug: string;
  source: 'easyui' | 'motion' | 'magicui' | '21st' | 'omnistore' | 'nexxbuild';
  title: string;
  description: string;
  category: string;
  dependencies: string[];
  files: { path: string; target: string }[];
  license: string;
  author: string;
  authorUrl: string;
  origin: string;
  credit?: string;
};
