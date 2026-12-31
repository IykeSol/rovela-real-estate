import { address, pages } from '@/lib/content';

export default function sitemap() {
  return [...pages.map((p) => p.href), '/privacy', '/terms'].map((path) => ({ url: address + (path === '/' ? '' : path) }));
}
