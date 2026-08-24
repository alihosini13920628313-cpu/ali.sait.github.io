'use client';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/content/Cards';
import { useI18n } from '@/i18n/LocaleProvider';
import { learning } from '@/lib/content';

export default function Page() {
  const { t, pick } = useI18n();
  const counts = {
    done: learning.filter((l) => l.status === 'done').length,
    current: learning.filter((l) => l.status === 'current').length,
    next: learning.filter((l) => l.status === 'next').length,
  };

  return (
    <>
      <PageHeader eyebrow="Journey" title={t.learning.title} description={t.learning.subtitle} icon="chart"
        stats={[
          { label: t.learning.done, value: counts.done },
          { label: t.learning.current, value: counts.current },
          { label: t.learning.next, value: counts.next },
        ]} />

      <div className="container-page section">
        <ol className="relative mx-auto max-w-2xl space-y-6 border-s-2 border-line ps-8">
          {learning.map((step, i) => (
            <li key={step.key} className="relative animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
              <span className={`absolute -start-[2.4rem] top-0 grid h-8 w-8 place-items-center rounded-full border-2 bg-bg ${
                step.status === 'done' ? 'border-success text-success'
                : step.status === 'current' ? 'border-brand-500 text-brand-600'
                : 'border-line text-subtle'}`}>
                <Icon name={step.icon} size={15} />
              </span>
              <div className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold">{pick(step.label)}</h2>
                  <span className={`badge ${step.status === 'done' ? 'badge-success' : step.status === 'current' ? 'badge-brand' : 'badge-muted'}`}>
                    {t.learning[step.status]}
                  </span>
                </div>
                {pick(step.note) ? (
                  <p className="mt-2 text-[13px] leading-7 text-muted">{pick(step.note)}</p>
                ) : (
                  <p className="mt-2 font-mono text-[11px] text-subtle" dir="ltr">data/learning.json → &quot;{step.key}&quot;.note</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
