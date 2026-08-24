import type { MetadataRoute } from 'next';
import { site, projects, research, articles, programs } from '@/lib/content';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.siteUrl;
  const now = new Date();

  const statics = ['', '/about', '/projects', '/research', '/articles', '/programs',
    '/resources', '/achievements', '/learning', '/assistant', '/contact', '/search']
    .map((p) => ({
      url: `${base}${p}/`.replace(/\/+$/, '/'),
      lastModified: now,
      changeFrequency: (p === '' ? 'weekly' : 'monthly') as 'weekly' | 'monthly',
      priority: p === '' ? 1 : 0.7,
    }));

  const items = [
    ...projects.map((i) => ({ path: `/projects/${i.slug}/`, date: i.date })),
    ...research.map((i) => ({ path: `/research/${i.slug}/`, date: i.date })),
    ...articles.map((i) => ({ path: `/articles/${i.slug}/`, date: i.date })),
    ...programs.map((i) => ({ path: `/programs/${i.slug}/`, date: i.date })),
  ].map((i) => ({
    url: `${base}${i.path}`,
    lastModified: i.date ? new Date(i.date) : now,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [...statics, ...items];
}
