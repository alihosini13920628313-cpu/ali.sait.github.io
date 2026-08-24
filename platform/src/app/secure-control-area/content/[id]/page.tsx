import { notFound } from 'next/navigation';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requirePagePermission('content.read');
  const { id } = await params;
  const [content, categories, tags] = await Promise.all([
    prisma.content.findUnique({ where: { id }, include: { tags: { include: { tag: true } } } }),
    prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.tag.findMany({ select: { slug: true, name: true }, orderBy: { useCount: 'desc' } }),
  ]);
  if (!content) notFound();

  let payload: Record<string, any> = {};
  try { payload = JSON.parse(content.payload || '{}'); } catch { payload = {}; }

  const initial = {
    type: content.type, slug: content.slug, locale: content.locale, title: content.title,
    subtitle: content.subtitle ?? '', excerpt: content.excerpt, body: content.body,
    coverUrl: content.coverUrl ?? '', status: content.status, visibility: content.visibility,
    previewChars: content.previewChars, version: content.version,
    publishAt: content.publishAt ? content.publishAt.toISOString() : '',
    featured: content.featured, boost: content.boost, excluded: content.excluded,
    categoryId: content.categoryId ?? '', tags: content.tags.map((t) => t.tag.slug),
    metaTitle: content.metaTitle ?? '', metaDescription: content.metaDescription ?? '',
    keywords: content.keywords ?? '', canonicalUrl: content.canonicalUrl ?? '', payload,
  };

  return <ContentEditor initial={initial} contentId={content.id} categories={categories} tags={tags} />;
}
