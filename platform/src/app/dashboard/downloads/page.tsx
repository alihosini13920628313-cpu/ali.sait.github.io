import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/Static';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { bytes, timeAgo } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requirePageUser();
  const events = await prisma.downloadEvent.findMany({
    where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 100, include: { file: true },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold">دانلودهای من</h1>
        <p className="mt-1.5 text-[13.5px] text-muted tabular">{events.length.toLocaleString('fa-IR')} دانلود ثبت‌شده</p>
      </header>
      {events.length === 0 ? (
        <EmptyState icon="download" title="هنوز فایلی دانلود نکرده‌اید"
          action={<Link href="/downloads" className="btn-primary btn-sm">مرکز دانلود</Link>} />
      ) : (
        <ul className="space-y-2.5">
          {events.map((e) => (
            <li key={e.id} className="card flex items-center gap-3.5 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600"><Icon name="file" size={16} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold">{e.file.title}</p>
                <p className="text-[11px] text-subtle tabular">{e.file.kind} · {bytes(e.file.sizeBytes)} · {timeAgo(e.createdAt)}</p>
              </div>
              <a href={`/api/downloads/${e.file.slug}`} className="btn-secondary btn-sm shrink-0"><Icon name="download" size={13} />دوباره</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
