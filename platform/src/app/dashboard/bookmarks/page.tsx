import { ContentCard } from '@/components/content/ContentCard';
import { EmptyState } from '@/components/ui/Static';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { toCard } from '@/lib/content';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requirePageUser();
  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id }, orderBy: { createdAt: 'desc' },
    include: { content: { include: { category: true, tags: { include: { tag: true } } } } },
  });

  const grouped = bookmarks.reduce<Record<string, any[]>>((acc, b) => {
    (acc[b.content.type] ??= []).push(toCard(b.content));
    return acc;
  }, {});
  const LABEL: Record<string, string> = { ARTICLE: 'مقالات', RESEARCH: 'تحقیقات', PROJECT: 'پروژه‌ها', PROGRAM: 'ابزارها', TUTORIAL: 'آموزش‌ها' };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-xl font-extrabold">ذخیره‌شده‌ها</h1>
        <p className="mt-1.5 text-[13.5px] text-muted">{bookmarks.length.toLocaleString('fa-IR')} مورد ذخیره‌شده</p>
      </header>
      {bookmarks.length === 0 ? (
        <EmptyState icon="bookmark" title="هنوز چیزی ذخیره نکرده‌اید"
          body="با دکمه‌ی «ذخیره» در هر مطلب، آن را برای بعد نگه دارید."
          action={<Link href="/articles" className="btn-primary btn-sm">مرور مقالات</Link>} />
      ) : (
        Object.entries(grouped).map(([type, items]) => (
          <section key={type}>
            <h2 className="mb-4 text-[15px] font-extrabold">{LABEL[type] ?? type} <span className="text-[12px] font-normal text-subtle tabular">({items.length.toLocaleString('fa-IR')})</span></h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((i) => <ContentCard key={i.id} item={i} />)}</div>
          </section>
        ))
      )}
    </div>
  );
}
