import Link from 'next/link';
import { PageHeader } from '@/components/content/PageHeader';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/Static';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { bytes, compact, dateShort, contentHref } from '@/lib/format';

export const metadata = {
  title: 'مرکز دانلود',
  description: 'دانلود مقالات PDF، کد منبع، مجموعه‌داده‌ها، مستندات و منابع آموزشی کاوش.',
  alternates: { canonical: '/downloads' },
};
export const dynamic = 'force-dynamic';

const KINDS: Record<string, { label: string; icon: string }> = {
  PDF: { label: 'اسناد PDF', icon: 'file' },
  ZIP: { label: 'بسته‌های فشرده', icon: 'folder' },
  CODE: { label: 'کد منبع', icon: 'code' },
  DATASET: { label: 'مجموعه‌داده', icon: 'database' },
  DOC: { label: 'مستندات', icon: 'book' },
  IMAGE: { label: 'تصاویر', icon: 'grid' },
  MATERIAL: { label: 'منابع آموزشی', icon: 'star' },
  OTHER: { label: 'سایر', icon: 'file' },
};

export default async function DownloadsPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const user = await getCurrentUser();

  const [files, totals, kinds] = await Promise.all([
    prisma.fileAsset.findMany({
      where: { scanStatus: { not: 'REJECTED' }, ...(kind ? { kind } : {}) },
      orderBy: { downloadCount: 'desc' },
      include: { content: { select: { title: true, type: true, slug: true } } },
    }),
    prisma.fileAsset.aggregate({ _sum: { sizeBytes: true, downloadCount: true }, _count: { id: true } }),
    prisma.fileAsset.groupBy({ by: ['kind'], _count: { kind: true } }),
  ]);

  return (
    <>
      <PageHeader eyebrow="Download Center" title="مرکز دانلود" icon="download"
        description="مقالات، کد منبع، مجموعه‌داده‌ها و منابع آموزشی — همه در یک جا، با ثبت دقیق آمار دانلود."
        stats={[
          { label: 'فایل', value: totals._count.id },
          { label: 'مجموع دانلود', value: totals._sum.downloadCount ?? 0 },
          { label: 'حجم کل', value: bytes(totals._sum.sizeBytes ?? 0) },
        ]} />

      <div className="container-page section">
        <div className="mb-7 flex flex-wrap gap-2">
          <Link href="/downloads" className={`chip ${!kind ? 'chip-active' : ''}`}>همه</Link>
          {kinds.map((k) => (
            <Link key={k.kind} href={`/downloads?kind=${k.kind}`} className={`chip ${kind === k.kind ? 'chip-active' : ''}`}>
              <Icon name={KINDS[k.kind]?.icon ?? 'file'} size={12} />
              {KINDS[k.kind]?.label ?? k.kind}
              <span className="text-[10px] opacity-70 tabular">{k._count.kind.toLocaleString('fa-IR')}</span>
            </Link>
          ))}
        </div>

        {!user && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-md border border-warning/40 bg-warning/8 p-4 text-[13px]">
            <Icon name="lock" size={16} className="text-warning" />
            <span className="flex-1 text-muted">دانلود فایل‌ها نیازمند حساب کاربری رایگان است.</span>
            <Link href="/register" className="btn-primary btn-sm">ساخت حساب</Link>
          </div>
        )}

        {files.length === 0 ? (
          <EmptyState icon="folder" title="فایلی در این دسته وجود ندارد" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {files.map((f) => (
              <article key={f.id} className="card card-hover flex flex-col p-4">
                <div className="flex items-start gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-white"
                    style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                    <Icon name={KINDS[f.kind]?.icon ?? 'file'} size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-bold leading-6">{f.title}</h2>
                    {f.description && <p className="mt-1 line-clamp-2 text-[12.5px] leading-6 text-muted">{f.description}</p>}
                    {f.content && (
                      <Link href={contentHref(f.content.type, f.content.slug)} className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] text-brand-600 hover:underline">
                        <Icon name="external" size={11} />{f.content.title}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-subtle tabular">
                    <span className="badge-muted">{f.kind}</span>
                    <span>{bytes(f.sizeBytes)}</span>
                    <span className="flex items-center gap-1"><Icon name="download" size={11} />{compact(f.downloadCount)}</span>
                    <span>{dateShort(f.createdAt)}</span>
                  </div>
                  <a href={`/api/downloads/${f.slug}`} className={user ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
                    <Icon name={user ? 'download' : 'lock'} size={13} />{user ? 'دانلود' : 'ورود لازم است'}
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
