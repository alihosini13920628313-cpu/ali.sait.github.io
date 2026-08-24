import { ContentListPage, buildMetadata, type ListPageConfig } from '@/components/content/ListPage';

const cfg: ListPageConfig = {
  type: 'TUTORIAL', basePath: '/tutorials', eyebrow: 'Tutorials', title: 'آموزش‌ها', icon: 'play',
  description: 'آموزش‌های گام‌به‌گام و کاربردی برای یادگیری عملی مفاهیم و ابزارها.',
};

export const metadata = buildMetadata(cfg);
export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ContentListPage cfg={cfg} searchParams={searchParams} />;
}
