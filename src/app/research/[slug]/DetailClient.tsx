'use client';
import { notFound } from 'next/navigation';
import { DetailView } from '@/components/views/DetailView';
import { useI18n } from '@/i18n/LocaleProvider';
import { research } from '@/lib/content';

export function DetailClient({ slug }: { slug: string }) {
  const { t } = useI18n();
  const item = research.find((i) => i.slug === slug);
  if (!item) notFound();
  const related = research
    .filter((i) => i.slug !== slug && (!item.category || i.category === item.category))
    .slice(0, 3);
  return <DetailView item={item as any} kind="research" crumbLabel={t.nav.research} related={related as any} />;
}
