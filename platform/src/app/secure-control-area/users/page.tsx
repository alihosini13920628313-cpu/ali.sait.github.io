import { UserTable } from '@/components/admin/AdminActions';
import { Pagination } from '@/components/ui/Static';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePagePermission('users.read');
  const sp = await searchParams;
  const page = Number(sp.page || 1), size = 20;
  const where = sp.q ? { OR: [{ email: { contains: sp.q } }, { name: { contains: sp.q } }] } : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where, skip: (page - 1) * size, take: size, orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, email: true, isActive: true, emailVerified: true,
        roles: { include: { role: true } }, _count: { select: { views: true, bookmarks: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">کاربران</h1>
          <p className="mt-1 text-[12.5px] text-muted tabular">{total.toLocaleString('fa-IR')} کاربر</p>
        </div>
        <form action="/secure-control-area/users" className="flex gap-2">
          <input name="q" defaultValue={sp.q} placeholder="جست‌وجوی نام یا ایمیل…" className="input h-9 text-[12.5px]" />
          <button className="btn-secondary btn-sm">جست‌وجو</button>
        </form>
      </header>
      <UserTable users={JSON.parse(JSON.stringify(users))} />
      <Pagination page={page} pages={Math.ceil(total / size) || 1} basePath="/secure-control-area/users" params={sp} />
    </div>
  );
}
