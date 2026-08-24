'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/content/Cards';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import { site, learning } from '@/lib/content';

export default function Page() {
  const { t, pick } = useI18n();
  const { num } = useFormat();

  return (
    <>
      <PageHeader eyebrow="About" title={pick(site.owner.name)} description={pick(site.owner.title)} icon="user" />

      <div className="container-page section grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-12">
          <section>
            <dl className="mb-7 grid gap-3 sm:grid-cols-3">
              {[
                { icon: 'star', label: t.about.status, value: pick(site.owner.status) },
                { icon: 'globe', label: t.about.location, value: pick(site.owner.location) },
                { icon: 'user', label: t.about.languages, value: pick(site.owner.languages).join(' · ') },
              ].map((x) => (
                <div key={x.label} className="card flex items-center gap-3 p-3.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600">
                    <Icon name={x.icon} size={15} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] text-subtle">{x.label}</dt>
                    <dd className="truncate text-[12.5px] font-semibold">{x.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <p className="text-[14px] leading-8 text-muted">{pick(site.owner.intro)}</p>
          </section>

          <section>
            <h2 className="mb-5 text-xl font-extrabold">{t.learning.title}</h2>
            <ol className="relative space-y-5 border-s-2 border-line ps-6">
              {learning.map((step) => (
                <li key={step.key} className="relative">
                  <span className={`absolute -start-[1.85rem] top-1 grid h-4 w-4 place-items-center rounded-full border-2 bg-bg ${
                    step.status === 'done' ? 'border-success' : step.status === 'current' ? 'border-brand-500' : 'border-line'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      step.status === 'done' ? 'bg-success' : step.status === 'current' ? 'bg-brand-500' : 'bg-subtle'}`} />
                  </span>
                  <p className="flex flex-wrap items-center gap-2 text-[14px] font-bold">
                    <Icon name={step.icon} size={14} className="text-brand-600" />{pick(step.label)}
                    <span className={`badge ${step.status === 'done' ? 'badge-success' : step.status === 'current' ? 'badge-brand' : 'badge-muted'}`}>
                      {t.learning[step.status]}
                    </span>
                  </p>
                  {pick(step.note) && <p className="mt-1 text-[13px] leading-7 text-muted">{pick(step.note)}</p>}
                </li>
              ))}
            </ol>
            <Link href="/learning/" className="btn-secondary btn-sm mt-6">{t.common.viewAll}<Icon name="arrow" size={13} className="flip-x" /></Link>
          </section>

          <section>
            <h2 className="mb-5 text-xl font-extrabold">{t.about.goals}</h2>
            <ul className="space-y-2.5">
              {pick(site.goals).map((g: string) => (
                <li key={g} className="flex items-start gap-2.5 text-[13.5px] leading-7 text-muted">
                  <Icon name="check" size={15} className="mt-1.5 shrink-0 text-success" />{g}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:h-fit">
          <div className="card p-5">
            <h2 className="mb-4 text-[14px] font-extrabold">{t.about.skills}</h2>
            <div className="space-y-3">
              {site.skills.map((s) => (
                <div key={s.name}>
                  <div className="mb-1 flex justify-between text-[11.5px]">
                    <span className="text-muted" dir="ltr">{s.name}</span>
                    <span className="tabular text-subtle">{num(s.level)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                    <div className="h-full rounded-full" style={{ width: `${s.level}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">{t.about.focus}</h2>
            <div className="flex flex-wrap gap-1.5">
              {site.focus.map((f) => <span key={f} className="chip !py-1 !text-[11px]" dir="ltr">{f}</span>)}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">{t.about.stack}</h2>
            <div className="flex flex-wrap gap-1.5">
              {site.stack.map((s) => <span key={s} className="rounded-full bg-line/60 px-2 py-1 font-mono text-[10px]" dir="ltr">{s}</span>)}
            </div>
          </div>

          <Link href="/contact/" className="btn-primary w-full"><Icon name="mail" size={16} />{t.home.getInTouch}</Link>
        </aside>
      </div>
    </>
  );
}
