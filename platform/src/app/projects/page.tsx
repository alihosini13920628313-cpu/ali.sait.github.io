import { ContentListPage, buildMetadata, type ListPageConfig } from '@/components/content/ListPage';

const cfg: ListPageConfig = {
  type: 'PROJECT', basePath: '/projects', eyebrow: 'Projects', title: 'پروژه‌ها', icon: 'layers',
  description: 'سیستم‌ها و نرم‌افزارهایی که ساخته‌ام، همراه با معماری، چالش‌ها، کد منبع و دموی زنده.',
};

export const metadata = buildMetadata(cfg);
export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ContentListPage cfg={cfg} searchParams={searchParams} />;
}
