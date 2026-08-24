import 'server-only';
import { cache } from 'react';
import { prisma } from './db';
import { previewMarkdown } from './markdown';
import type { SessionUser } from './auth';

export type ContentType = 'ARTICLE' | 'RESEARCH' | 'PROJECT' | 'PROGRAM' | 'TUTORIAL' | 'DOC';

export const listQuery = {
  category: true,
  author: { select: { name: true, username: true, avatarUrl: true } },
  tags: { include: { tag: true } },
};

export type ListParams = {
  type?: ContentType | ContentType[];
  category?: string;
  tag?: string;
  q?: string;
  sort?: 'newest' | 'popular' | 'trending' | 'oldest';
  featured?: boolean;
  page?: number;
  size?: number;
};

/** Published-only listing with filters, sorting and pagination. */
export async function listContent(p: ListParams = {}) {
  const size = Math.min(48, p.size ?? 12);
  const page = Math.max(1, p.page ?? 1);

  const where: any = { status: 'PUBLISHED' };
  if (p.type) where.type = Array.isArray(p.type) ? { in: p.type } : p.type;
  if (p.featured) where.featured = true;
  if (p.category) where.category = { slug: p.category };
  if (p.tag) where.tags = { some: { tag: { slug: p.tag } } };
  if (p.q) where.OR = [{ title: { contains: p.q } }, { excerpt: { contains: p.q } }, { body: { contains: p.q } }];

  const orderBy =
    p.sort === 'popular' ? { views: 'desc' as const }
    : p.sort === 'trending' ? { trendScore: 'desc' as const }
    : p.sort === 'oldest' ? { publishedAt: 'asc' as const }
    : { publishedAt: 'desc' as const };

  const [items, total] = await Promise.all([
    prisma.content.findMany({ where, include: listQuery, orderBy, skip: (page - 1) * size, take: size }),
    prisma.content.count({ where }),
  ]);

  return {
    items: items.map(toCard),
    total, page, size, pages: Math.ceil(total / size) || 1,
  };
}

export function toCard(c: any) {
  return {
    id: c.id, type: c.type, slug: c.slug, title: c.title, subtitle: c.subtitle, excerpt: c.excerpt,
    coverUrl: c.coverUrl, category: c.category?.name ?? null, categorySlug: c.category?.slug ?? null,
    tags: (c.tags ?? []).map((t: any) => t.tag.name),
    tagSlugs: (c.tags ?? []).map((t: any) => t.tag.slug),
    readingTime: c.readingTime, views: c.views, likeCount: c.likeCount, bookmarkCount: c.bookmarkCount,
    publishedAt: c.publishedAt, visibility: c.visibility, version: c.version, featured: c.featured,
    author: c.author?.name ?? null,
  };
}

/** Single content with gating applied server-side (never trust the client). */
export const getContent = cache(async function getContent(type: ContentType, slug: string, user: SessionUser | null) {
  const c = await prisma.content.findFirst({
    where: { type, slug, locale: 'fa' },
    include: {
      ...listQuery,
      files: { where: {}, orderBy: { createdAt: 'desc' } },
      relFrom: { include: { to: { include: listQuery } } },
      relTo: { include: { from: { include: listQuery } } },
      revisions: { orderBy: { createdAt: 'desc' }, take: 6, select: { version: true, createdAt: true, note: true } },
    },
  });
  if (!c) return null;

  const isStaff = !!user && (user.roles.includes('ADMIN') || user.roles.includes('EDITOR'));
  if (c.status !== 'PUBLISHED' && !isStaff && c.authorId !== user?.id) return null;

  const gated = c.visibility === 'AUTHENTICATED' && !user;
  const body = gated ? previewMarkdown(c.body, c.previewChars) : c.body;

  let payload: Record<string, any> = {};
  try { payload = JSON.parse(c.payload || '{}'); } catch { payload = {}; }
  if (gated) {
    // Gate the long-form structured sections too
    for (const k of ['methodology', 'experiments', 'results', 'discussion', 'conclusion']) {
      if (typeof payload[k] === 'string') delete payload[k];
    }
  }

  const related = [
    ...c.relFrom.map((r) => toCard(r.to)),
    ...c.relTo.map((r) => toCard(r.from)),
  ].filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i);

  return {
    ...toCard(c),
    body, payload, gated, status: c.status,
    metaTitle: c.metaTitle, metaDescription: c.metaDescription, keywords: c.keywords, canonicalUrl: c.canonicalUrl,
    updatedAt: c.updatedAt, createdAt: c.createdAt,
    files: c.files, related, revisions: c.revisions, authorId: c.authorId,
    authorName: c.author?.name ?? null, authorUsername: c.author?.username ?? null,
  };
});

export async function siteStats() {
  const [articles, research, projects, programs, users, views, downloads, files] = await Promise.all([
    prisma.content.count({ where: { type: 'ARTICLE', status: 'PUBLISHED' } }),
    prisma.content.count({ where: { type: 'RESEARCH', status: 'PUBLISHED' } }),
    prisma.content.count({ where: { type: 'PROJECT', status: 'PUBLISHED' } }),
    prisma.content.count({ where: { type: 'PROGRAM', status: 'PUBLISHED' } }),
    prisma.user.count(),
    prisma.content.aggregate({ _sum: { views: true } }),
    prisma.downloadEvent.count(),
    prisma.fileAsset.count(),
  ]);
  return { articles, research, projects, programs, users, views: views._sum.views ?? 0, downloads, files };
}

export async function taxonomies() {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ include: { _count: { select: { contents: true } } }, orderBy: { name: 'asc' } }),
    prisma.tag.findMany({ orderBy: { useCount: 'desc' }, take: 40 }),
  ]);
  return { categories, tags };
}

/** Publish anything whose scheduled time has arrived (called from page loads + cron endpoint). */
export async function runPublishScheduler() {
  const due = await prisma.content.findMany({
    where: { status: { in: ['DRAFT', 'REVIEW'] }, publishAt: { not: null, lte: new Date() } },
    select: { id: true },
  });
  if (!due.length) return 0;
  await prisma.content.updateMany({
    where: { id: { in: due.map((d) => d.id) } },
    data: { status: 'PUBLISHED', publishedAt: new Date(), publishAt: null },
  });
  return due.length;
}
