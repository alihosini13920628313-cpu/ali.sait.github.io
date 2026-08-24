import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { TaxonomyManager } from '@/components/admin/TaxonomyManager';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('taxonomy.manage');
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ include: { _count: { select: { contents: true } } }, orderBy: { name: 'asc' } }),
    prisma.tag.findMany({ include: { _count: { select: { contents: true } } }, orderBy: { useCount: 'desc' } }),
  ]);
  return <TaxonomyManager categories={JSON.parse(JSON.stringify(categories))} tags={JSON.parse(JSON.stringify(tags))} />;
}
