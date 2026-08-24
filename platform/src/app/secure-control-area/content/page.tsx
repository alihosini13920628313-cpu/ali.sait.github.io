import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { Pagination } from '@/components/ui/Static';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { contentHref, dateShort, statusLabel, typeLabel } from '@/lib/format';
import { DeleteContentButton } from '@/components/admin/AdminActions';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePagePermission('content.read');
  const sp = await searchParams;
  const page = Number(sp.page || 1), size = 20;

  const where: any = {};
  if (sp.type) where.type = sp.type;
  if (sp.status) where.status = sp.status;
  if (sp.q) where.OR = [{ title: { contains: sp.q } }, { slug: { contains: sp.q } }];

  const [items, total, counts] = await Promise.all([
    prisma.content.findMany({ where, skip: (page - 1) * size, take: size, orderBy: { updatedAt: 'desc' }, include: { category: true, author: { select: { name: true } } } }),
    prisma.content.count({ where }),
    prisma.content.groupBy({ by: ['status'], _count: { status: true } }),
  ]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">مدیریت محتوا</h1>
          <p className="mt-1 text-[12.5px] text-muted tabular">{total.toLocaleString('fa-IR')} مورد</p>
        </div>
        <Link href="/secure-control-area/content/new" className="btn-primary btn-sm"><Icon name="plus" size={14} />محتوای جدید</Link>
      </header>

      <form className="flex flex-wrap gap-2" action="/secure-control-area/content">
        <input name="q" defaultValue={sp.q} placeholder="جست‌وجو…" className="input h-9 max-w-xs text-[12.5px]" />
        <select name="type" defaultValue={sp.type ?? ''} className="select h-9 w-auto text-[12.5px]">
          <option value="">همه انواع</option>
          {Object.entries(typeLabel).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ''} className="select h-9 w-auto text-[12.5px]">
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}
        </select>
        <button className="btn-secondary btn-sm">اعمال</button>
        {counts.map((c) => (
          <span key={c.status} className="badge-muted self-center">{statusLabel[c.status]?.fa ?? c.status}: {c._count.status.toLocaleString('fa-IR')}</span>
        ))}
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-line/25 text-start">
              {['عنوان', 'نوع', 'وضعیت', 'دسته', 'بازدید', 'به‌روزرسانی', ''].map((h) => (
                <th key={h} className="px-3 py-2.5 text-start font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-b border-line last:border-0 hover:bg-line/15">
                <td className="max-w-[240px] px-3 py-2.5">
                  <Link href={`/secure-control-area/content/${c.id}`} className="line-clamp-1 font-semibold hover:text-brand-600">{c.title}</Link>
                  <span className="font-mono text-[10px] text-subtle" dir="ltr">/{c.slug}</span>
                </td>
                <td className="px-3 py-2.5"><span className="badge-muted">{typeLabel[c.type]?.fa}</span></td>
                <td className="px-3 py-2.5"><span className={statusLabel[c.status]?.cls}>{statusLabel[c.status]?.fa}</span></td>
                <td className="px-3 py-2.5 text-muted">{c.category?.name ?? '—'}</td>
                <td className="px-3 py-2.5 tabular text-muted">{c.views.toLocaleString('fa-IR')}</td>
                <td className="px-3 py-2.5 tabular text-subtle">{dateShort(c.updatedAt)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-1">
                    <Link href={contentHref(c.type, c.slug)} target="_blank" className="icon-btn h-7 w-7" title="پیش‌نمایش"><Icon name="eye" size={13} /></Link>
                    <Link href={`/secure-control-area/content/${c.id}`} className="icon-btn h-7 w-7" title="ویرایش"><Icon name="edit" size={13} /></Link>
                    <DeleteContentButton id={c.id} title={c.title} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={Math.ceil(total / size) || 1} basePath="/secure-control-area/content" params={sp} />
    </div>
  );
}
