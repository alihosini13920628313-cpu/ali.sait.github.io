'use client';
import { CollectionView } from '@/components/views/CollectionView';
import { useI18n } from '@/i18n/LocaleProvider';
import { research } from '@/lib/content';

export default function Page() {
  const { t } = useI18n();
  return (
    <CollectionView
      items={research} kind="research" eyebrow="Research Lab" icon="flask"
      title={t.nav.research} description={t.nav.research}
      emptyMessage={t.empty.research}
    />
  );
}
