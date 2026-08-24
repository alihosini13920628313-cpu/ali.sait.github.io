import { ContentEditor } from '@/components/admin/ContentEditor';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('content.create');
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.tag.findMany({ select: { slug: true, name: true }, orderBy: { useCount: 'desc' } }),
  ]);
  return <ContentEditor categories={categories} tags={tags} />;
}
