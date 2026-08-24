'use client';
import { notFound } from 'next/navigation';
import { DetailView } from '@/components/views/DetailView';
import { useI18n } from '@/i18n/LocaleProvider';
import { programs } from '@/lib/content';

export function DetailClient({ slug }: { slug: string }) {
  const { t } = useI18n();
  const item = programs.find((i) => i.slug === slug);
  if (!item) notFound();
  const related = programs
    .filter((i) => i.slug !== slug && (!item.category || i.category === item.category))
    .slice(0, 3);
  return <DetailView item={item as any} kind="program" crumbLabel={t.nav.programs} related={related as any} />;
}
