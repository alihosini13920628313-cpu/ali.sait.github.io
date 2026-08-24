import Link from 'next/link';
import { PageHeader } from '@/components/content/PageHeader';
import { ContentCard } from '@/components/content/ContentCard';
import { Icon } from '@/components/ui/Icon';
import { Pagination, EmptyState } from '@/components/ui/Static';
import { search, searchTrends } from '@/lib/search';
import { taxonomies } from '@/lib/content';
import { typeLabel } from '@/lib/format';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { normalizeText } from '@/lib/text';

export const metadata = {
  title: 'جست‌وجو',
  description: 'جست‌وجوی یکپارچه در مقالات، تحقیقات، پروژه‌ها، ابزارها و آموزش‌های کاوش.',
  alternates: { canonical: '/search' },
};
export const dynamic = 'force-dynamic';

const TYPES = ['ARTICLE', 'RESEARCH', 'PROJECT', 'PROGRAM', 'TUTORIAL'];

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = sp.q ?? '';
  const page = Number(sp.page || 1);

  const [result, { categories, tags }, trends] = await Promise.all([
    search({
      q, types: sp.type ? sp.type.split(',') : undefined, category: sp.category, tag: sp.tag,
      sort: (sp.sort as any) || 'relevance', page, size: 10,
    }),
    taxonomies(),
    searchTrends(8),
  ]);

  if (q.trim().length > 1) {
    const user = await getCurrentUser();
    prisma.searchQuery.create({ data: { query: q, normalized: normalizeText(q), results: result.total, userId: user?.id ?? null } }).catch(() => {});
  }

  const mk = (patch: Record<string, string | undefined>) => {
    const merged: Record<string, string | undefined> = { ...sp, ...patch, page: undefined };
    const p = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) if (value) p.set(key, value);
    return `/search?${p.toString()}`;
  };

  return (
    <>
      <PageHeader eyebrow="Search Engine" title="جست‌وجوی یکپارچه" icon="search"
        description="موتور جست‌وجوی اختصاصی کاوش: رتبه‌بندی BM25، تحمل غلط تایپی، پیشنهاد خودکار و فیلترهای چندلایه." />

      <div className="container-page section">
        <form action="/search" method="get" role="search" className="relative mb-6">
          <Icon name="search" size={17} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-subtle" />
          <input name="q" defaultValue={q} placeholder="مثلاً: RAG، سیستم پیشنهاددهنده، امنیت مدل…" aria-label="عبارت جست‌وجو"
            className="input h-13 py-3.5 ps-12 pe-28 text-[15px]" autoFocus />
          <button className="btn-primary absolute end-2 top-1/2 -translate-y-1/2">جست‌وجو</button>
        </form>

        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* Facets */}
          <aside className="space-y-6">
            <div>
              <p className="mb-2.5 text-[12px] font-bold">نوع محتوا</p>
              <div className="space-y-1">
                <Link href={mk({ type: undefined })} className={`flex items-center justify-between rounded-xs px-2.5 py-1.5 text-[12.5px] ${!sp.type ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:bg-line/40'}`}>
                  همه<span className="tabular text-[11px]">{result.total.toLocaleString('fa-IR')}</span>
                </Link>
                {TYPES.map((t) => {
                  const count = result.facets.types.find((f) => f.value === t)?.count ?? 0;
                  return (
                    <Link key={t} href={mk({ type: t })}
                      className={`flex items-center justify-between rounded-xs px-2.5 py-1.5 text-[12.5px] ${sp.type === t ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:bg-line/40'}`}>
                      <span className="flex items-center gap-2"><Icon name={typeLabel[t].icon} size={13} />{typeLabel[t].fa}</span>
                      <span className="tabular text-[11px]">{count.toLocaleString('fa-IR')}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-[12px] font-bold">دسته‌بندی</p>
              <div className="flex flex-wrap gap-1.5">
                {categories.filter((c) => c._count.contents).map((c) => (
                  <Link key={c.slug} href={mk({ category: sp.category === c.slug ? undefined : c.slug })}
                    className={`chip !py-1 !text-[11px] ${sp.category === c.slug ? 'chip-active' : ''}`}>{c.name}</Link>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-[12px] font-bold">برچسب‌های پرکاربرد</p>
              <div className="flex flex-wrap gap-1.5">
                {tags.slice(0, 14).map((t) => (
                  <Link key={t.slug} href={mk({ tag: sp.tag === t.slug ? undefined : t.slug })}
                    className={`chip !py-1 !text-[11px] ${sp.tag === t.slug ? 'chip-active' : ''}`}>{t.name}</Link>
                ))}
              </div>
            </div>

            {!!trends.length && (
              <div>
                <p className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold"><Icon name="chart" size={13} className="text-accent" />جست‌وجوهای پرتکرار</p>
                <div className="flex flex-wrap gap-1.5">
                  {trends.map((t) => (
                    <Link key={t.query} href={`/search?q=${encodeURIComponent(t.query)}`} className="chip !py-1 !text-[11px]">
                      {t.query}<span className="text-[9px] opacity-60 tabular">{t.count.toLocaleString('fa-IR')}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Results */}
          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-muted tabular">
                {result.total.toLocaleString('fa-IR')} نتیجه{q ? ` برای «${q}»` : ''}
                {result.corrected.length > 0 && <span className="ms-2 text-[12px] text-accent">(اصلاح خودکار: {result.corrected.join('، ')})</span>}
              </p>
              <div className="flex gap-1">
                {[['relevance', 'مرتبط‌ترین'], ['newest', 'جدیدترین'], ['popular', 'پربازدید'], ['trending', 'داغ']].map(([v, l]) => (
                  <Link key={v} href={mk({ sort: v })}
                    className={`rounded-xs px-2.5 py-1 text-[12px] font-semibold ${(sp.sort ?? 'relevance') === v ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:text-fg'}`}>{l}</Link>
                ))}
              </div>
            </div>

            {result.hits.length === 0 ? (
              <EmptyState icon="search" title="نتیجه‌ای یافت نشد"
                body={q ? `برای «${q}» موردی پیدا نشد. املای عبارت را بررسی کنید یا از کلیدواژه‌ی کلی‌تری استفاده کنید.` : 'برای شروع، عبارتی را جست‌وجو کنید یا یکی از برچسب‌ها را انتخاب کنید.'} />
            ) : (
              <ol className="space-y-4">
                {result.hits.map((h) => (
                  <li key={h.id} className="card card-hover p-4">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="badge-brand">{typeLabel[h.type]?.fa ?? h.type}</span>
                      {h.category && <span className="text-subtle">{h.category}</span>}
                      {h.visibility === 'AUTHENTICATED' && <span className="badge-warning"><Icon name="lock" size={9} />اعضا</span>}
                      <span className="ms-auto font-mono text-[10px] text-subtle" title="امتیاز ارتباط">{h.score.toFixed(2)}</span>
                    </div>
                    <h2 className="text-[15px] font-bold leading-7">
                      <Link href={h.href} className="hover:text-brand-600">{h.title}</Link>
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-7 text-muted">{h.snippet || h.excerpt}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-subtle tabular">
                      <span className="flex items-center gap-1"><Icon name="clock" size={11} />{h.readingTime} دقیقه</span>
                      <span className="flex items-center gap-1"><Icon name="eye" size={11} />{h.views.toLocaleString('fa-IR')}</span>
                      {h.tags.slice(0, 3).map((t) => <span key={t} className="rounded-full bg-line/60 px-2 py-0.5">{t}</span>)}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            <Pagination page={result.page} pages={result.pages} basePath="/search" params={sp} />
          </div>
        </div>
      </div>
    </>
  );
}
