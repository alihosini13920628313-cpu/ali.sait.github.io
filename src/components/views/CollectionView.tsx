'use client';
import { useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n/LocaleProvider';
import { ContentCard, PageHeader, EmptySection, KIND_META } from '@/components/content/Cards';
import { categoriesOf, tagsOf, type BaseItem } from '@/lib/content';

type Kind = keyof typeof KIND_META;

/**
 * Generic collection page: search + category filter + tag filter + sort.
 * Filtering happens client-side over the JSON data layer, which keeps the
 * whole page static-exportable while still feeling like a real app.
 */
export function CollectionView({
  items, kind, eyebrow, title, description, icon, emptyMessage,
}: {
  items: (BaseItem & Record<string, any>)[];
  kind: Kind;
  eyebrow: string;
  title: string;
  description: string;
  icon: string;
  emptyMessage: string;
}) {
  const { t, pick, locale } = useI18n();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<'newest' | 'title'>('newest');

  const categories = useMemo(() => categoriesOf(items), [items]);
  const tags = useMemo(() => tagsOf(items), [items]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((i) => (!cat || i.category === cat))
      .filter((i) => (!tag || (i.tags ?? []).includes(tag)))
      .filter((i) => {
        if (!needle) return true;
        const hay = [
          i.title.fa, i.title.en,
          i.subtitle?.fa, i.subtitle?.en,
          i.description?.fa, i.description?.en,
          i.category, (i.tags ?? []).join(' '), (i.technologies ?? []).join(' '),
        ].filter(Boolean).join(' ').toLowerCase();
        return hay.includes(needle);
      })
      .sort((a, b) =>
        sort === 'title'
          ? pick(a.title).localeCompare(pick(b.title), locale === 'fa' ? 'fa' : 'en')
          : (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0),
      );
  }, [items, q, cat, tag, sort, pick, locale]);

  const hasFilters = !!q || !!cat || !!tag;

  return (
    <>
      <PageHeader
        eyebrow={eyebrow} title={title} description={description} icon={icon}
        stats={[
          { label: title, value: items.length },
          { label: t.common.category, value: categories.length },
          { label: t.common.tags, value: tags.length },
        ]}
      />

      <div className="container-page section">
        {items.length === 0 ? (
          <EmptySection icon={icon} message={emptyMessage} />
        ) : (
          <>
            <div className="mb-8 space-y-4">
              <div className="relative">
                <Icon name="search" size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                <input value={q} onChange={(e) => setQ(e.target.value)} className="input ps-11" placeholder={t.common.searchPlaceholder} aria-label={t.common.search} />
                {q && (
                  <button onClick={() => setQ('')} className="icon-btn absolute end-2 top-1/2 -translate-y-1/2" aria-label={t.common.close}>
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>

              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => setCat(null)} className={`chip ${!cat ? 'chip-active' : ''}`}>{t.common.all}</button>
                  {categories.map((c) => (
                    <button key={c} onClick={() => setCat(cat === c ? null : c)} className={`chip ${cat === c ? 'chip-active' : ''}`} dir="ltr">{c}</button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                {tags.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Icon name="tag" size={13} className="text-subtle" />
                    {tags.slice(0, 12).map((tg) => (
                      <button key={tg} onClick={() => setTag(tag === tg ? null : tg)} className={`chip !py-1 !text-[11px] ${tag === tg ? 'chip-active' : ''}`}>{tg}</button>
                    ))}
                  </div>
                ) : <span />}

                <div className="flex items-center gap-1.5">
                  <Icon name="filter" size={13} className="text-subtle" />
                  {([['newest', t.common.date], ['title', t.nav.search]] as const).map(([v, l]) => (
                    <button key={v} onClick={() => setSort(v)}
                      className={`rounded-xs px-2.5 py-1 text-[12px] font-semibold transition-colors ${sort === v ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:text-fg'}`}>
                      {v === 'newest' ? l : 'A–Z'}
                    </button>
                  ))}
                  {hasFilters && (
                    <button onClick={() => { setQ(''); setCat(null); setTag(null); }} className="ms-2 text-[11px] font-semibold text-danger hover:underline">
                      {t.common.close}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="mb-5 text-[13px] text-muted tabular">
              {filtered.length.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US')} {t.common.results}
            </p>

            {filtered.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((i) => <ContentCard key={i.slug} item={i} kind={kind} />)}
              </div>
            ) : (
              <EmptySection icon="search" message={t.common.noResults} hint={t.empty.hint} />
            )}
          </>
        )}
      </div>
    </>
  );
}
