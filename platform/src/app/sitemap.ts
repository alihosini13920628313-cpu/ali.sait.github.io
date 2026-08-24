import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { env } from '@/lib/env';
import { contentHref } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.SITE_URL;
  const statics: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/articles`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/research`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/projects`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/programs`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/tutorials`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/downloads`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/assistant`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/search`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/contact`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const contents = await prisma.content.findMany({
    where: { status: 'PUBLISHED' },
    select: { type: true, slug: true, updatedAt: true, featured: true },
  }).catch(() => []);

  const categories = await prisma.category.findMany({ select: { slug: true } }).catch(() => []);

  return [
    ...statics,
    ...contents.map((c) => ({
      url: `${base}${contentHref(c.type, c.slug)}`,
      lastModified: c.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: c.featured ? 0.9 : 0.7,
    })),
    ...categories.map((c) => ({ url: `${base}/search?category=${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.4 })),
  ];
}
