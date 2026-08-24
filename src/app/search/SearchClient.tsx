'use client';
import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, EmptySection, KIND_META } from '@/components/content/Cards';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import { runSearch } from '@/lib/search';

function Inner() {
  const { t, pick, locale } = useI18n();
  const { num, date } = useFormat();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [kind, setKind] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);

  useEffect(() => { setQ(params.get('q') ?? ''); }, [params]);

  const result = useMemo(
    () => runSearch(q, locale, { kind: kind ?? undefined, category: category ?? undefined }),
    [q, locale, kind, category],
  );

  // Keep the URL shareable without triggering a navigation
  useEffect(() => {
    const url = new URL(window.location.href);
    if (q) url.searchParams.set('q', q); else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.toString());
  }, [q]);

  return (
    <>
      <PageHeader eyebrow="Search" title={t.nav.search} description={t.common.searchPlaceholder} icon="search" />

      <div className="container-page section">
        <div className="relative mb-6">
          <Icon name="search" size={17} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-subtle" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
            className="input py-3.5 ps-12 pe-12 text-[15px]" placeholder={t.common.searchPlaceholder} aria-label={t.common.search} />
          {q && (
            <button onClick={() => setQ('')} className="icon-btn absolute end-2.5 top-1/2 -translate-y-1/2" aria-label={t.common.close}>
              <Icon name="close" size={15} />
            </button>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <div>
              <p className="mb-2.5 text-[12px] font-bold">{t.common.filter}</p>
              <div className="space-y-1">
                <button onClick={() => setKind(null)}
                  className={`flex w-full items-center justify-between rounded-xs px-2.5 py-1.5 text-[12.5px] ${!kind ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:bg-line/40'}`}>
                  {t.common.all}<span className="tabular text-[11px]">{num(result.total)}</span>
                </button>
                {result.facets.kinds.map((f) => (
                  <button key={f.value} onClick={() => setKind(kind === f.value ? null : f.value)}
                    className={`flex w-full items-center justify-between rounded-xs px-2.5 py-1.5 text-[12.5px] ${kind === f.value ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:bg-line/40'}`}>
                    <span className="flex items-center gap-2">
                      <Icon name={KIND_META[f.value]?.icon ?? 'file'} size={13} />
                      {(t.nav as Record<string, string>)[`${f.value}s`] ?? f.value}
                    </span>
                    <span className="tabular text-[11px]">{num(f.count)}</span>
                  </button>
                ))}
              </div>
            </div>

            {result.facets.categories.length > 0 && (
              <div>
                <p className="mb-2.5 text-[12px] font-bold">{t.common.category}</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.facets.categories.map((c) => (
                    <button key={c.value} onClick={() => setCategory(category === c.value ? null : c.value)}
                      className={`chip !py-1 !text-[11px] ${category === c.value ? 'chip-active' : ''}`} dir="ltr">{c.value}</button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <div className="min-w-0">
            <p className="mb-5 text-[13px] text-muted tabular">
              {num(result.total)} {t.common.results}
              {result.corrected.length > 0 && <span className="ms-2 text-accent">({result.corrected.join('، ')})</span>}
            </p>

            {result.hits.length === 0 ? (
              <EmptySection icon="search" message={t.common.noResults} hint={t.empty.hint} />
            ) : (
              <ol className="space-y-3">
                {result.hits.map((h) => (
                  <li key={h.id}>
                    <Link href={h.href} className="card card-hover block p-4">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="badge-brand"><Icon name={KIND_META[h.kind]?.icon ?? 'file'} size={10} />{h.kind}</span>
                        {h.category && <span className="text-subtle" dir="ltr">{h.category}</span>}
                        {h.draft && <span className="badge-warning">{t.common.draft}</span>}
                        <span className="ms-auto font-mono text-[10px] text-subtle">{h.score.toFixed(2)}</span>
                      </div>
                      <h2 className="text-[15px] font-bold leading-7">{pick(h.title)}</h2>
                      {pick(h.description) && <p className="mt-1 line-clamp-2 text-[13px] leading-7 text-muted">{pick(h.description)}</p>}
                      {(h.tags.length > 0 || h.date) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-subtle">
                          {h.date && <span className="tabular">{date(h.date)}</span>}
                          {h.tags.slice(0, 4).map((tg) => <span key={tg} className="rounded-full bg-line/60 px-2 py-0.5">{tg}</span>)}
                        </div>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function SearchClient() {
  return <Suspense fallback={<div className="container-page section"><div className="skeleton h-40" /></div>}><Inner /></Suspense>;
}
