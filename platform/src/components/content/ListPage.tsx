import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/content/PageHeader';
import { ContentFilters } from '@/components/content/Filters';
import { ContentGrid } from '@/components/content/ContentGrid';
import { SkeletonGrid } from '@/components/ui/Static';
import { listContent, taxonomies, runPublishScheduler, type ContentType } from '@/lib/content';
import { prisma } from '@/lib/db';

export type ListPageConfig = {
  type: ContentType;
  basePath: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: string;
  cols?: 2 | 3 | 4;
};

export function buildMetadata(cfg: ListPageConfig): Metadata {
  return {
    title: cfg.title,
    description: cfg.description,
    alternates: { canonical: cfg.basePath },
    openGraph: { title: cfg.title, description: cfg.description, url: cfg.basePath, type: 'website' },
  };
}

export async function ContentListPage({
  cfg, searchParams,
}: { cfg: ListPageConfig; searchParams: Promise<Record<string, string | undefined>> }) {
  await runPublishScheduler();
  const sp = await searchParams;
  const { categories, tags } = await taxonomies();

  const data = await listContent({
    type: cfg.type,
    category: sp.category,
    tag: sp.tag,
    q: sp.q,
    sort: (sp.sort as any) ?? 'newest',
    page: Number(sp.page || 1),
    size: 12,
  });

  const totalViews = await prisma.content.aggregate({ where: { type: cfg.type, status: 'PUBLISHED' }, _sum: { views: true } });

  const usedCategories = categories.filter((c) => c._count.contents > 0);

  return (
    <>
      <PageHeader
        eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} icon={cfg.icon}
        stats={[
          { label: 'مورد منتشرشده', value: data.total },
          { label: 'مجموع بازدید', value: totalViews._sum.views ?? 0 },
          { label: 'دسته‌بندی', value: usedCategories.length },
        ]}
      />
      <div className="container-page section">
        <Suspense fallback={<div className="skeleton h-12 w-full" />}>
          <ContentFilters
            categories={usedCategories.map((c) => ({ value: c.slug, label: c.name, count: c._count.contents }))}
            tags={tags.map((t) => ({ value: t.slug, label: t.name }))}
          />
        </Suspense>
        <p className="mb-5 text-[13px] text-muted tabular">
          {data.total.toLocaleString('fa-IR')} نتیجه
          {sp.q ? ` برای «${sp.q}»` : ''}
        </p>
        <Suspense fallback={<SkeletonGrid />}>
          <ContentGrid items={data.items} page={data.page} pages={data.pages} basePath={cfg.basePath} searchParams={sp} cols={cfg.cols ?? 3} />
        </Suspense>
      </div>
    </>
  );
}
