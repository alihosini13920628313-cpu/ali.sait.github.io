import { ContentListPage, buildMetadata, type ListPageConfig } from '@/components/content/ListPage';

const cfg: ListPageConfig = {
  type: 'RESEARCH', basePath: '/research', eyebrow: 'Research Hub', title: 'تحقیقات', icon: 'flask',
  description: 'پژوهش‌های علمی و فنی با ساختار کامل آکادمیک: چکیده، روش‌شناسی، آزمایش‌ها، نتایج، بحث و منابع.',
};

export const metadata = buildMetadata(cfg);
export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ContentListPage cfg={cfg} searchParams={searchParams} />;
}
