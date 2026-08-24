import { ContentCard, type CardContent } from './ContentCard';
import { EmptyState, Pagination } from '@/components/ui/Static';

export function ContentGrid({
  items, page, pages, basePath, searchParams, cols = 3,
}: { items: CardContent[]; page: number; pages: number; basePath: string; searchParams: Record<string, string | undefined>; cols?: 2 | 3 | 4 }) {
  if (!items.length) {
    return <EmptyState icon="search" title="محتوایی یافت نشد" body="فیلترها را تغییر دهید یا عبارت دیگری را جست‌وجو کنید." />;
  }
  const grid = cols === 2 ? 'sm:grid-cols-2' : cols === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3';
  return (
    <>
      <div className={`grid gap-5 ${grid}`}>
        {items.map((i) => <ContentCard key={i.id} item={i} />)}
      </div>
      <Pagination page={page} pages={pages} basePath={basePath} params={searchParams} />
    </>
  );
}
