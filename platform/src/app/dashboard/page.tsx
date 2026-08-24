import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { ContentCard, SectionHeader } from '@/components/content/ContentCard';
import { StatCard, AreaChart } from '@/components/ui/Charts';
import { EmptyState } from '@/components/ui/Static';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { recommendForUser, rebuildUserInterests } from '@/lib/recommend';
import { toCard } from '@/lib/content';
import { contentHref, timeAgo } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function DashboardHome() {
  const user = await requirePageUser();

  const [bookmarks, history, downloads, notifications, interests, reco, continueReading] = await Promise.all([
    prisma.bookmark.count({ where: { userId: user.id } }),
    prisma.readingHistory.findMany({ where: { userId: user.id }, orderBy: { lastReadAt: 'desc' }, take: 30, include: { content: { include: { category: true, tags: { include: { tag: true } } } } } }),
    prisma.downloadEvent.count({ where: { userId: user.id } }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    prisma.userInterest.findMany({ where: { userId: user.id }, orderBy: { weight: 'desc' }, take: 6 }),
    recommendForUser({ userId: user.id, limit: 4 }),
    prisma.readingHistory.findMany({
      where: { userId: user.id, completed: false, progress: { gt: 0.05 } },
      orderBy: { lastReadAt: 'desc' }, take: 3,
      include: { content: { include: { category: true, tags: { include: { tag: true } } } } },
    }),
  ]);

  if (interests.length === 0) await rebuildUserInterests(user.id).catch(() => {});

  const totalSeconds = history.reduce((s, h) => s + h.seconds, 0);
  const completed = history.filter((h) => h.completed).length;

  // 14-day reading activity
  const series = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(Date.now() - (13 - i) * 864e5);
    const key = day.toISOString().slice(0, 10);
    const value = history.filter((h) => h.lastReadAt.toISOString().slice(0, 10) === key).length;
    return { label: day.toLocaleDateString('fa-IR', { month: 'numeric', day: 'numeric' }), value };
  });

  return (
    <div className="space-y-9">
      <header>
        <h1 className="text-xl font-extrabold">سلام {user.name.split(' ')[0]} 👋</h1>
        <p className="mt-1.5 text-[13.5px] text-muted">خلاصه‌ی فعالیت شما و محتوایی که احتمالاً دوست خواهید داشت.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<Icon name="bookmark" size={16} />} label="ذخیره‌شده‌ها" value={bookmarks} />
        <StatCard icon={<Icon name="book" size={16} />} label="مطالب خوانده‌شده" value={completed} hint={`از ${history.length.toLocaleString('fa-IR')} مورد`} />
        <StatCard icon={<Icon name="clock" size={16} />} label="زمان مطالعه" value={`${Math.round(totalSeconds / 60).toLocaleString('fa-IR')} دقیقه`} />
        <StatCard icon={<Icon name="download" size={16} />} label="دانلودها" value={downloads} />
      </div>

      {continueReading.length > 0 && (
        <section>
          <SectionHeader eyebrow="Continue" title="ادامه‌ی مطالعه" />
          <div className="space-y-3">
            {continueReading.map((h) => (
              <Link key={h.id} href={contentHref(h.content.type, h.content.slug)} className="card card-hover block p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="line-clamp-1 text-[13.5px] font-bold">{h.content.title}</p>
                  <span className="shrink-0 text-[11px] tabular text-subtle">{Math.round(h.progress * 100).toLocaleString('fa-IR')}٪</span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line/70">
                  <div className="h-full rounded-full" style={{ width: `${h.progress * 100}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                </div>
                <p className="mt-1.5 text-[11px] text-subtle">آخرین مطالعه {timeAgo(h.lastReadAt)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeader eyebrow="For you" title="پیشنهاد اختصاصی شما" href="/dashboard/recommended" />
        {reco.length ? (
          <div className="grid gap-5 sm:grid-cols-2">{reco.map((r) => <ContentCard key={r.id} item={r} />)}</div>
        ) : (
          <EmptyState icon="sparkles" title="هنوز داده‌ی کافی نداریم"
            body="چند مطلب بخوانید یا علاقه‌مندی‌های خود را انتخاب کنید تا پیشنهادها دقیق شوند."
            action={<Link href="/dashboard/interests" className="btn-primary btn-sm">انتخاب علاقه‌مندی‌ها</Link>} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">فعالیت مطالعه (۱۴ روز اخیر)</h2>
          <AreaChart data={series} height={160} label="فعالیت مطالعه" />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 flex items-center justify-between text-[14px] font-extrabold">
            پروفایل علاقه‌ی شما
            <Link href="/dashboard/interests" className="text-[11px] font-semibold text-brand-600 hover:underline">ویرایش</Link>
          </h2>
          {interests.length ? (
            <div className="space-y-2.5">
              {interests.map((i) => (
                <div key={i.id}>
                  <div className="mb-1 flex justify-between text-[12px]">
                    <span className="text-muted" dir="ltr">{i.topic}</span>
                    <span className="tabular font-semibold">{i.weight.toFixed(2)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, i.weight * 100)}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-muted">هنوز پروفایلی ساخته نشده است. با مطالعه‌ی محتوا، این بخش خودکار پر می‌شود.</p>
          )}
        </div>
      </div>

      {notifications > 0 && (
        <Link href="/dashboard/notifications" className="card card-hover flex items-center gap-3 p-4">
          <span className="grid h-9 w-9 place-items-center rounded-sm bg-brand-500/12 text-brand-600"><Icon name="bell" size={16} /></span>
          <span className="flex-1 text-[13.5px] font-semibold">{notifications.toLocaleString('fa-IR')} اعلان خوانده‌نشده دارید</span>
          <Icon name="arrow" size={15} className="flip-x text-subtle" />
        </Link>
      )}
    </div>
  );
}
