import { Pagination } from '@/components/ui/Static';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const COLORS: Record<string, string> = {
  'auth.login': 'badge-success', 'auth.login_failed': 'badge-danger', 'auth.logout': 'badge-muted',
  'content.create': 'badge-brand', 'content.update': 'badge-brand', 'content.delete': 'badge-danger',
  'admin.access': 'badge-warning', 'file.download': 'badge-muted',
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePagePermission('admin.access');
  const sp = await searchParams;
  const page = Number(sp.page || 1), size = 30;
  const where = sp.action ? { action: { contains: sp.action } } : {};

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({ where, skip: (page - 1) * size, take: size, orderBy: { createdAt: 'desc' }, include: { actor: { select: { name: true, email: true } } } }),
    prisma.auditLog.count({ where }),
  ]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-extrabold">لاگ حسابرسی</h1>
        <p className="mt-1 text-[12.5px] text-muted tabular">{total.toLocaleString('fa-IR')} رویداد ثبت‌شده — ورود، تغییر محتوا، دانلود و فعالیت مدیریتی.</p>
      </header>
      <form action="/secure-control-area/logs" className="flex gap-2">
        <input name="action" defaultValue={sp.action} placeholder="فیلتر بر اساس نوع رویداد…" className="input h-9 max-w-xs text-[12.5px]" dir="ltr" />
        <button className="btn-secondary btn-sm">فیلتر</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead><tr className="border-b border-line bg-line/25">{['رویداد', 'کاربر', 'موجودیت', 'زمان'].map((h) => <th key={h} className="px-3 py-2.5 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {items.map((l) => (
              <tr key={l.id} className="border-b border-line last:border-0">
                <td className="px-3 py-2.5"><span className={COLORS[l.action] ?? 'badge-muted'} dir="ltr">{l.action}</span></td>
                <td className="px-3 py-2.5 text-muted">{l.actor?.name ?? 'مهمان'}</td>
                <td className="px-3 py-2.5 font-mono text-[10px] text-subtle" dir="ltr">{l.entity ?? '—'}{l.entityId ? `:${l.entityId.slice(0, 8)}` : ''}</td>
                <td className="px-3 py-2.5 tabular text-subtle">{new Date(l.createdAt).toLocaleString('fa-IR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.ceil(total / size) || 1} basePath="/secure-control-area/logs" params={sp} />
    </div>
  );
}
