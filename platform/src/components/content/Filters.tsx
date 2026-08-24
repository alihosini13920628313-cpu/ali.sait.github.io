'use client';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Icon } from '@/components/ui/Icon';

export type FilterOption = { value: string; label: string; count?: number };

export function ContentFilters({
  categories, tags, sorts = true, showSearch = true,
}: { categories: FilterOption[]; tags: FilterOption[]; sorts?: boolean; showSearch?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') ?? '');
  const [openTags, setOpenTags] = useState(false);

  useEffect(() => { setQ(sp.get('q') ?? ''); }, [sp]);

  const setParam = (key: string, value?: string) => {
    const p = new URLSearchParams(sp.toString());
    if (!value) p.delete(key); else p.set(key, value);
    p.delete('page');
    router.push(`${pathname}?${p.toString()}`, { scroll: false });
  };

  const active = (key: string, value: string) => sp.get(key) === value;
  const hasFilters = ['q', 'category', 'tag', 'sort'].some((k) => sp.get(k));

  const SORTS: FilterOption[] = [
    { value: 'newest', label: 'جدیدترین' },
    { value: 'popular', label: 'پربازدیدترین' },
    { value: 'trending', label: 'داغ‌ترین' },
  ];

  return (
    <div className="mb-8 space-y-4">
      {showSearch && (
        <form onSubmit={(e) => { e.preventDefault(); setParam('q', q || undefined); }} role="search" className="relative">
          <Icon name="search" size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو در این بخش…" aria-label="جست‌وجو" className="input ps-11 pe-24" />
          <button type="submit" className="btn-primary btn-sm absolute end-1.5 top-1/2 -translate-y-1/2">جست‌وجو</button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setParam('category')} className={`chip ${!sp.get('category') ? 'chip-active' : ''}`}>همه دسته‌ها</button>
        {categories.map((c) => (
          <button key={c.value} onClick={() => setParam('category', c.value)} className={`chip ${active('category', c.value) ? 'chip-active' : ''}`}>
            {c.label}{c.count !== undefined && <span className="text-[10px] opacity-70 tabular">{c.count.toLocaleString('fa-IR')}</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setOpenTags((o) => !o)} aria-expanded={openTags} className="chip">
            <Icon name="tag" size={12} />برچسب‌ها
            <Icon name="chevron" size={12} className={openTags ? 'rotate-90' : ''} />
          </button>
          {sp.get('tag') && (
            <button onClick={() => setParam('tag')} className="chip chip-active">{sp.get('tag')}<Icon name="close" size={11} /></button>
          )}
          {hasFilters && (
            <button onClick={() => router.push(pathname, { scroll: false })} className="text-[11px] font-semibold text-danger hover:underline">
              پاک کردن فیلترها
            </button>
          )}
        </div>

        {sorts && (
          <div className="flex items-center gap-1.5">
            <Icon name="filter" size={13} className="text-subtle" />
            {SORTS.map((s) => (
              <button key={s.value} onClick={() => setParam('sort', s.value)}
                className={`rounded-xs px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                  (sp.get('sort') ?? 'newest') === s.value ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:text-fg'}`}>
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {openTags && (
        <div className="flex flex-wrap gap-1.5 rounded-md border border-line bg-surface p-3 animate-fade-up">
          {tags.map((t) => (
            <button key={t.value} onClick={() => setParam('tag', active('tag', t.value) ? undefined : t.value)}
              className={`chip !py-1 !text-[11px] ${active('tag', t.value) ? 'chip-active' : ''}`}>
              {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
