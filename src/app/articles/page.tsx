'use client';
import { CollectionView } from '@/components/views/CollectionView';
import { useI18n } from '@/i18n/LocaleProvider';
import { articles } from '@/lib/content';

export default function Page() {
  const { t } = useI18n();
  return (
    <CollectionView
      items={articles} kind="article" eyebrow="Articles" icon="book"
      title={t.nav.articles} description={t.nav.articles}
      emptyMessage={t.empty.articles}
    />
  );
}
