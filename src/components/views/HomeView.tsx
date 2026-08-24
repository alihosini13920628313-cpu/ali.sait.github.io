'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import { ContentCard, SectionHeader, EmptySection } from '@/components/content/Cards';
import {
  site, featuredProjects, latestArticles, latestResearch, learning, stats,
} from '@/lib/content';

export function HomeView() {
  const { t, pick, locale } = useI18n();
  const { num } = useFormat();
  const s = stats();
  const fp = featuredProjects(3);
  const la = latestArticles(3);
  const lr = latestResearch(2);

  const statItems = [
    { key: 'projects', value: s.projects, icon: 'layers' },
    { key: 'research', value: s.research, icon: 'flask' },
    { key: 'articles', value: s.articles, icon: 'book' },
    { key: 'programs', value: s.programs, icon: 'cpu' },
    { key: 'achievements', value: s.achievements, icon: 'star' },
    { key: 'technologies', value: s.technologies, icon: 'code' },
  ] as const;

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 aurora" aria-hidden />
        <div className="absolute inset-0 grid-backdrop" aria-hidden />
        <div className="container-page relative py-16 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
            <div className="animate-fade-up">
              <span className="badge-brand mb-5 gap-2 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                {pick(site.owner.status)}
              </span>

              <h1 className="text-3xl font-extrabold leading-[1.35] text-balance sm:text-4xl lg:text-[3rem]">
                {pick(site.owner.name)}
              </h1>
              <p className="mt-3 text-base font-semibold text-brand-600 sm:text-lg" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
                {pick(site.owner.title)}
              </p>
              <p className="lead mt-5 max-w-xl text-pretty">{pick(site.owner.intro)}</p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/projects/" className="btn-primary btn-lg">
                  <Icon name="layers" size={18} />{t.home.exploreProjects}
                </Link>
                <Link href="/research/" className="btn-secondary btn-lg">
                  <Icon name="flask" size={18} />{t.home.researchLab}
                </Link>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted">
                <span className="flex items-center gap-1.5"><Icon name="globe" size={13} className="text-brand-600" />{pick(site.owner.location)}</span>
                <span className="flex items-center gap-1.5"><Icon name="user" size={13} className="text-brand-600" />{pick(site.owner.languages).join(' · ')}</span>
                {site.owner.github && (
                  <a href={site.owner.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-brand-600">
                    <Icon name="github" size={13} />GitHub<Icon name="external" size={11} />
                  </a>
                )}
              </div>
            </div>

            {/* Skills panel */}
            <div className="animate-fade-up card overflow-hidden lg:w-full lg:max-w-md lg:justify-self-end">
              <div className="flex items-center gap-2 border-b border-line bg-line/25 px-4 py-2.5" dir="ltr">
                <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                <span className="ms-2 font-mono text-[11px] text-subtle">skills.json</span>
              </div>
              <div className="space-y-3 p-5">
                {site.skills.slice(0, 6).map((sk) => (
                  <div key={sk.name}>
                    <div className="mb-1 flex justify-between text-[11.5px]">
                      <span className="font-medium text-muted" dir="ltr">{sk.name}</span>
                      <span className="tabular text-subtle">{num(sk.level)}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${sk.level}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1.5 border-t border-line pt-4">
                  {site.stack.slice(0, 7).map((tech) => (
                    <span key={tech} className="rounded-full bg-line/60 px-2 py-0.5 font-mono text-[10px] text-muted" dir="ltr">{tech}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Statistics — derived from the data layer, never hard-coded */}
          <dl className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {statItems.map((st) => (
              <div key={st.key} className="card p-4 text-center">
                <Icon name={st.icon} size={17} className="mx-auto mb-2 text-brand-600" />
                <dd className="text-xl font-extrabold tabular">{num(st.value)}</dd>
                <dt className="mt-0.5 text-[11px] text-muted">{(t.stats as Record<string, string>)[st.key]}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Focus areas ──────────────────────────────────── */}
      <section className="section-tight">
        <div className="container-page">
          <SectionHeader eyebrow="Focus" title={t.home.focusAreas} />
          <div className="flex flex-wrap gap-2">
            {site.focus.map((f) => (
              <span key={f} className="chip" dir="ltr">{f}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured projects ────────────────────────────── */}
      <section className="section">
        <div className="container-page">
          <SectionHeader eyebrow="Projects" title={t.home.featuredProjects} href="/projects/" />
          {fp.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {fp.map((p) => <ContentCard key={p.slug} item={p} kind="project" />)}
            </div>
          ) : <EmptySection icon="layers" message={t.empty.projects} />}
        </div>
      </section>

      {/* ── Research + Articles ──────────────────────────── */}
      <section className="section-tight">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeader eyebrow="Research" title={t.home.latestResearch} href="/research/" />
            {lr.length ? (
              <div className="grid gap-5">{lr.map((r) => <ContentCard key={r.slug} item={r} kind="research" />)}</div>
            ) : <EmptySection icon="flask" message={t.empty.research} />}
          </div>
          <div>
            <SectionHeader eyebrow="Articles" title={t.home.latestArticles} href="/articles/" />
            {la.length ? (
              <div className="grid gap-3">{la.map((a) => <ContentCard key={a.slug} item={a} kind="article" compact />)}</div>
            ) : <EmptySection icon="book" message={t.empty.articles} />}
          </div>
        </div>
      </section>

      {/* ── Learning journey ─────────────────────────────── */}
      <section className="section">
        <div className="container-page">
          <SectionHeader eyebrow="Journey" title={t.home.learningPath} description={t.learning.subtitle} href="/learning/" />
          <ol className="flex flex-wrap items-center gap-2">
            {learning.map((step, i) => (
              <li key={step.key} className="flex items-center gap-2">
                <span className={`flex items-center gap-2 rounded-sm border px-3 py-2 text-[12.5px] font-semibold ${
                  step.status === 'done' ? 'border-success/40 bg-success/8 text-success'
                  : step.status === 'current' ? 'border-brand-500/50 bg-brand-500/10 text-brand-600'
                  : 'border-line text-muted'}`}>
                  <Icon name={step.icon} size={14} />{pick(step.label)}
                </span>
                {i < learning.length - 1 && <Icon name="arrow" size={13} className="flip-x shrink-0 text-subtle" />}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────── */}
      <section className="section">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-lg border border-line p-8 text-center sm:p-14">
            <div className="absolute inset-0 aurora" aria-hidden />
            <div className="relative">
              <h2 className="text-2xl font-extrabold sm:text-3xl">{t.home.ctaTitle}</h2>
              <p className="lead mx-auto mt-4 max-w-2xl">{t.home.ctaBody}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/contact/" className="btn-primary btn-lg"><Icon name="mail" size={18} />{t.home.getInTouch}</Link>
                <Link href="/about/" className="btn-secondary btn-lg"><Icon name="user" size={18} />{t.nav.about}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
