'use client';
import { notFound } from 'next/navigation';
import { DetailView } from '@/components/views/DetailView';
import { useI18n } from '@/i18n/LocaleProvider';
import { projects } from '@/lib/content';

export function DetailClient({ slug }: { slug: string }) {
  const { t } = useI18n();
  const item = projects.find((i) => i.slug === slug);
  if (!item) notFound();
  const related = projects
    .filter((i) => i.slug !== slug && (!item.category || i.category === item.category))
    .slice(0, 3);
  return <DetailView item={item as any} kind="project" crumbLabel={t.nav.projects} related={related as any} />;
}
