'use client';
import { CollectionView } from '@/components/views/CollectionView';
import { useI18n } from '@/i18n/LocaleProvider';
import { programs } from '@/lib/content';

export default function Page() {
  const { t } = useI18n();
  return (
    <CollectionView
      items={programs} kind="program" eyebrow="Programs & Tools" icon="cpu"
      title={t.nav.programs} description={t.nav.programs}
      emptyMessage={t.empty.programs}
    />
  );
}
