import { ContentListPage, buildMetadata, type ListPageConfig } from '@/components/content/ListPage';

const cfg: ListPageConfig = {
  type: 'PROGRAM', basePath: '/programs', eyebrow: 'Programs & Tools', title: 'برنامه‌ها و ابزارها', icon: 'cpu',
  description: 'ابزارهای آماده‌ی استفاده با راهنمای نصب، پیش‌نیازها، تغییرات نسخه و لینک دانلود.',
};

export const metadata = buildMetadata(cfg);
export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ContentListPage cfg={cfg} searchParams={searchParams} />;
}
