'use client';
import { useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, EmptySection } from '@/components/content/Cards';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import { achievements } from '@/lib/content';

const TYPE_ICON: Record<string, string> = {
  Certificate: 'star', Course: 'book', Competition: 'rocket', Research: 'flask', Project: 'layers', OpenSource: 'github',
};

export default function Page() {
  const { t, pick } = useI18n();
  const { date } = useFormat();
  const [type, setType] = useState<string | null>(null);
  const types = useMemo(() => [...new Set(achievements.map((a) => a.type).filter(Boolean) as string[])].sort(), []);
  const list = useMemo(() => achievements.filter((a) => !type || a.type === type), [type]);

  return (
    <>
      <PageHeader eyebrow="Achievements" title={t.nav.achievements} icon="star"
        stats={[{ label: t.stats.achievements, value: achievements.length }, { label: t.common.category, value: types.length }]} />

      <div className="container-page section">
        {achievements.length === 0 ? (
          <EmptySection icon="star" message={t.empty.achievements} />
        ) : (
          <>
            <div className="mb-7 flex flex-wrap gap-2">
              <button onClick={() => setType(null)} className={`chip ${!type ? 'chip-active' : ''}`}>{t.common.all}</button>
              {types.map((ty) => (
                <button key={ty} onClick={() => setType(type === ty ? null : ty)} className={`chip ${type === ty ? 'chip-active' : ''}`}>
                  <Icon name={TYPE_ICON[ty] ?? 'star'} size={12} />{ty}
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((a) => (
                <article key={a.slug} className="card card-hover p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-sm bg-warning/12 text-warning">
                    <Icon name={TYPE_ICON[a.type ?? ''] ?? 'star'} size={18} />
                  </span>
                  <h2 className="mt-3 text-[14px] font-bold leading-6">{pick(a.title)}</h2>
                  {a.issuer && <p className="mt-1 text-[12px] text-brand-600">{pick(a.issuer)}</p>}
                  {a.description && <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-6 text-muted">{pick(a.description)}</p>}
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[11px] text-subtle">
                    <span className="tabular">{a.date ? date(a.date) : ''}</span>
                    {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-semibold text-brand-600">{t.common.readMore}<Icon name="external" size={11} /></a>}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
