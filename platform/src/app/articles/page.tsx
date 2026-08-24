import { ContentListPage, buildMetadata, type ListPageConfig } from '@/components/content/ListPage';

const cfg: ListPageConfig = {
  type: 'ARTICLE', basePath: '/articles', eyebrow: 'Articles', title: 'مقالات', icon: 'book',
  description: 'مقالات فنی و تحلیلی درباره‌ی هوش مصنوعی، مهندسی نرم‌افزار، امنیت و علم داده — با فهرست مطالب، زمان مطالعه و پیشنهاد محتوای مرتبط.',
};

export const metadata = buildMetadata(cfg);
export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ContentListPage cfg={cfg} searchParams={searchParams} />;
}
