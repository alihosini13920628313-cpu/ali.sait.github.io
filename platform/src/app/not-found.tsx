import Link from 'next/link';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { Icon } from '@/components/ui/Icon';
import { prisma } from '@/lib/db';
import { contentHref } from '@/lib/format';

export const metadata = { title: 'صفحه یافت نشد', robots: { index: false } };

export default async function NotFound() {
  const popular = await prisma.content.findMany({
    where: { status: 'PUBLISHED' }, orderBy: { views: 'desc' }, take: 4,
    select: { id: true, title: true, type: true, slug: true },
  }).catch(() => []);

  return (
    <>
      <ErrorPage code="۴۰۴" icon="search" title="این مسیر در کاوش وجود ندارد"
        message="شاید محتوا جابه‌جا شده یا آدرس اشتباه تایپ شده باشد. از این‌جا ادامه دهید:" />
      {popular.length > 0 && (
        <div className="container-page -mt-10 pb-16">
          <p className="mb-4 text-center text-[12px] font-bold text-subtle">محبوب‌ترین مطالب</p>
          <div className="mx-auto grid max-w-3xl gap-2.5 sm:grid-cols-2">
            {popular.map((p) => (
              <Link key={p.id} href={contentHref(p.type, p.slug)} className="card card-hover flex items-center gap-2.5 p-3 text-[12.5px] font-semibold">
                <Icon name="arrow" size={14} className="flip-x shrink-0 text-brand-600" />
                <span className="line-clamp-1">{p.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
