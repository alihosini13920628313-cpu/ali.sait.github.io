'use client';
import { notFound } from 'next/navigation';
import { DetailView } from '@/components/views/DetailView';
import { useI18n } from '@/i18n/LocaleProvider';
import { articles } from '@/lib/content';

export function DetailClient({ slug }: { slug: string }) {
  const { t } = useI18n();
  const item = articles.find((i) => i.slug === slug);
  if (!item) notFound();
  const related = articles
    .filter((i) => i.slug !== slug && (!item.category || i.category === item.category))
    .slice(0, 3);
  return <DetailView item={item as any} kind="article" crumbLabel={t.nav.articles} related={related as any} />;
}
