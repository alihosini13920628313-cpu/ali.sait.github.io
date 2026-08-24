import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { EmptyState } from '@/components/ui/Static';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('admin.access');
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-extrabold">پیام‌های تماس</h1>
        <p className="mt-1 text-[12.5px] text-muted tabular">{messages.length.toLocaleString('fa-IR')} پیام</p>
      </header>
      {messages.length === 0 ? <EmptyState icon="mail" title="پیامی دریافت نشده است" /> : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-bold">{m.subject}</span>
                <span className={m.status === 'NEW' ? 'badge-brand' : 'badge-muted'}>{m.status}</span>
                <span className="ms-auto text-[11px] tabular text-subtle">{new Date(m.createdAt).toLocaleString('fa-IR')}</span>
              </div>
              <p className="mt-1 text-[11.5px] text-muted" dir="ltr">{m.name} · {m.email}</p>
              <p className="mt-2.5 whitespace-pre-wrap text-[13px] leading-7 text-muted">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
