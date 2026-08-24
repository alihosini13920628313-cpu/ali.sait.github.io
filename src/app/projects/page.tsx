'use client';
import { CollectionView } from '@/components/views/CollectionView';
import { useI18n } from '@/i18n/LocaleProvider';
import { projects } from '@/lib/content';

export default function Page() {
  const { t } = useI18n();
  return (
    <CollectionView
      items={projects} kind="project" eyebrow="Projects" icon="layers"
      title={t.nav.projects} description={t.nav.projects}
      emptyMessage={t.empty.projects}
    />
  );
}
