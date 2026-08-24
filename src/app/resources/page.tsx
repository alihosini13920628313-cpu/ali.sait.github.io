'use client';
import { useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, EmptySection } from '@/components/content/Cards';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import { resources } from '@/lib/content';

const TYPE_ICON: Record<string, string> = {
  PDF: 'file', Dataset: 'database', Code: 'code', Doc: 'book', Link: 'external', Material: 'star',
};

export default function Page() {
  const { t, pick } = useI18n();
  const { date } = useFormat();
  const [type, setType] = useState<string | null>(null);
  const types = useMemo(() => [...new Set(resources.map((r) => r.type).filter(Boolean) as string[])].sort(), []);
  const list = useMemo(() => resources.filter((r) => !type || r.type === type), [type]);

  return (
    <>
      <PageHeader eyebrow="Resources" title={t.nav.resources} icon="folder"
        description={t.empty.dataHint}
        stats={[{ label: t.stats.resources, value: resources.length }, { label: t.common.category, value: types.length }]} />

      <div className="container-page section">
        {resources.length === 0 ? (
          <EmptySection icon="folder" message={t.empty.resources} />
        ) : (
          <>
            <div className="mb-7 flex flex-wrap gap-2">
              <button onClick={() => setType(null)} className={`chip ${!type ? 'chip-active' : ''}`}>{t.common.all}</button>
              {types.map((ty) => (
                <button key={ty} onClick={() => setType(type === ty ? null : ty)} className={`chip ${type === ty ? 'chip-active' : ''}`}>
                  <Icon name={TYPE_ICON[ty] ?? 'file'} size={12} />{ty}
                </button>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {list.map((r) => (
                <article key={r.slug} className="card card-hover flex items-start gap-3.5 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-white"
                    style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                    <Icon name={TYPE_ICON[r.type ?? ''] ?? 'file'} size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-bold leading-6">{pick(r.title)}</h2>
                    {r.description && <p className="mt-1 line-clamp-2 text-[12.5px] leading-6 text-muted">{pick(r.description)}</p>}
                    <p className="mt-2 flex flex-wrap items-center gap-2.5 text-[11px] text-subtle tabular">
                      {r.type && <span className="badge-muted">{r.type}</span>}
                      {r.size && <span>{r.size}</span>}
                      {r.date && <span>{date(r.date)}</span>}
                    </p>
                  </div>
                  {r.url && (
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm shrink-0">
                      <Icon name="download" size={13} />{t.common.download}
                    </a>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
