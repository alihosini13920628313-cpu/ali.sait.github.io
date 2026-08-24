import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/Static';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { contentHref, timeAgo, typeLabel } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requirePageUser();
  const history = await prisma.readingHistory.findMany({
    where: { userId: user.id }, orderBy: { lastReadAt: 'desc' }, take: 100,
    include: { content: { select: { title: true, type: true, slug: true, readingTime: true, excerpt: true } } },
  });

  const totalMinutes = Math.round(history.reduce((s, h) => s + h.seconds, 0) / 60);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold">تاریخچه مطالعه</h1>
        <p className="mt-1.5 text-[13.5px] text-muted tabular">
          {history.length.toLocaleString('fa-IR')} مورد · مجموع {totalMinutes.toLocaleString('fa-IR')} دقیقه مطالعه
        </p>
      </header>

      {history.length === 0 ? (
        <EmptyState icon="history" title="تاریخچه‌ای وجود ندارد" body="هر مطلبی که بخوانید اینجا ثبت می‌شود تا بتوانید ادامه دهید."
          action={<Link href="/" className="btn-primary btn-sm">شروع مطالعه</Link>} />
      ) : (
        <ul className="space-y-2.5">
          {history.map((h) => (
            <li key={h.id}>
              <Link href={contentHref(h.content.type, h.content.slug)} className="card card-hover block p-4">
                <div className="flex items-start gap-3.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600">
                    <Icon name={typeLabel[h.content.type]?.icon ?? 'file'} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13.5px] font-bold">{h.content.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-muted">{h.content.excerpt}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/70">
                        <div className="h-full rounded-full" style={{ width: `${h.progress * 100}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                      </div>
                      <span className="shrink-0 text-[11px] tabular text-subtle">{Math.round(h.progress * 100).toLocaleString('fa-IR')}٪</span>
                      {h.completed && <span className="badge-success shrink-0"><Icon name="check" size={9} />کامل</span>}
                    </div>
                    <p className="mt-1.5 text-[11px] text-subtle tabular">{timeAgo(h.lastReadAt)} · {Math.round(h.seconds / 60).toLocaleString('fa-IR')} دقیقه</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
