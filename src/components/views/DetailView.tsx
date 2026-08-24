'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { Breadcrumbs } from '@/components/ui/Static';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import { ContentCard, gradientFor, KIND_META } from '@/components/content/Cards';
import { renderMarkdown } from '@/lib/markdown';
import type { Project, Research, Article, Program } from '@/lib/content';

type AnyItem = (Project & Research & Article & Program) & Record<string, any>;

export function DetailView({
  item, kind, crumbLabel, related = [],
}: {
  item: AnyItem;
  kind: keyof typeof KIND_META;
  crumbLabel: string;
  related?: AnyItem[];
}) {
  const { t, pick, locale } = useI18n();
  const { date } = useFormat();
  const meta = KIND_META[kind];

  const title = pick(item.title);
  const subtitle = item.subtitle ? pick(item.subtitle) : '';
  const description = item.description ? pick(item.description) : '';
  const bodyMd = item.body ? pick(item.body) : '';
  const { html, toc } = renderMarkdown(bodyMd || '');

  const features = item.features ? (pick(item.features) as string[]) : [];
  const challenges = item.challenges ? (pick(item.challenges) as string[]) : [];

  const links = [
    { href: item.github, icon: 'github', label: t.common.github },
    { href: item.demo, icon: 'play', label: t.common.demo },
    { href: item.documentation, icon: 'book', label: t.common.documentation },
    { href: item.download, icon: 'download', label: t.common.download },
    { href: item.pdf, icon: 'file', label: t.research.pdf },
    { href: item.code, icon: 'code', label: t.research.code },
    { href: item.dataset, icon: 'database', label: t.research.dataset },
  ].filter((l) => l.href);

  // Research long-form sections
  const sections = ([
    ['abstract', t.research.abstract],
    ['methodology', t.research.methodology],
    ['results', t.research.results],
    ['conclusion', t.research.conclusion],
  ] as const)
    .map(([key, label]) => ({ key, label, text: item[key] ? pick(item[key]) : '' }))
    .filter((s) => s.text);

  const isEmpty = !description && !bodyMd && !features.length && !sections.length;

  return (
    <article className="container-page py-8 sm:py-12">
      <Breadcrumbs items={[{ label: t.nav.home, href: '/' }, { label: crumbLabel, href: `${meta.base}/` }, { label: title }]} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <header className="mb-8">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="badge-brand"><Icon name={meta.icon} size={11} />{crumbLabel}</span>
              {item.category && <span className="badge-muted" dir="ltr">{item.category}</span>}
              {item.status && <span className="badge-success">{item.status}</span>}
              {item.version && <span className="badge-muted font-mono" dir="ltr">{item.version}</span>}
              {item.draft && <span className="badge-warning"><Icon name="warn" size={10} />{t.common.draft}</span>}
            </div>

            <div className="mb-5 flex items-start gap-4">
              <span className="hidden h-14 w-14 shrink-0 place-items-center rounded-md text-white sm:grid" style={{ backgroundImage: gradientFor(item.slug) }}>
                <Icon name={meta.icon} size={26} />
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1.5 text-base text-muted" dir={locale === 'fa' ? 'rtl' : 'ltr'}>{subtitle}</p>}
              </div>
            </div>

            {description && <p className="lead">{description}</p>}

            {(item.date || item.readingTime) && (
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3 text-[12px] text-muted tabular">
                {item.date && <span className="flex items-center gap-1.5"><Icon name="clock" size={13} />{date(item.date)}</span>}
                {item.readingTime ? <span className="flex items-center gap-1.5"><Icon name="book" size={13} />{item.readingTime} {t.common.minutes}</span> : null}
              </div>
            )}
          </header>

          {item.draft && isEmpty && (
            <div className="mb-8 flex items-start gap-3 rounded-md border border-warning/40 bg-warning/8 p-4">
              <Icon name="info" size={17} className="mt-0.5 shrink-0 text-warning" />
              <div>
                <p className="text-[13.5px] font-semibold">{t.project.draftNotice}</p>
                <p className="mt-1 font-mono text-[11px] text-subtle" dir="ltr">data/{kind}s.json → slug: &quot;{item.slug}&quot;</p>
              </div>
            </div>
          )}

          {html && <div className="prose-kavosh" dangerouslySetInnerHTML={{ __html: html }} />}

          {sections.map((s) => (
            <section key={s.key} id={s.key} className="prose-kavosh scroll-mt-24">
              <h2 className="md-h md-h2">{s.label}</h2>
              <div dangerouslySetInnerHTML={{ __html: renderMarkdown(s.text as string).html }} />
            </section>
          ))}

          {!!features.length && (
            <section id="features" className="mt-8 scroll-mt-24">
              <h2 className="mb-4 text-lg font-extrabold">{t.project.features}</h2>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5 rounded-sm border border-line p-3 text-[13px] leading-6">
                    <Icon name="check" size={15} className="mt-0.5 shrink-0 text-success" />{f}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!challenges.length && (
            <section id="challenges" className="mt-8 scroll-mt-24">
              <h2 className="mb-4 text-lg font-extrabold">{t.project.challenges}</h2>
              <ul className="space-y-2.5">
                {challenges.map((c, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13px] leading-7 text-muted">
                    <Icon name="warn" size={15} className="mt-1.5 shrink-0 text-warning" />{c}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!item.references?.length && (
            <section id="references" className="prose-kavosh mt-8 scroll-mt-24">
              <h2 className="md-h md-h2">{t.research.references}</h2>
              <ol className="md-list list-decimal" dir="auto">
                {item.references.map((r: string, i: number) => <li key={i} className="font-mono text-[12.5px] leading-7">{r}</li>)}
              </ol>
            </section>
          )}

          {!!item.screenshots?.length && (
            <section id="screenshots" className="mt-8 scroll-mt-24">
              <h2 className="mb-4 text-lg font-extrabold">{t.project.screenshots}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {item.screenshots.map((src: string, i: number) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={src} alt={`${title} — ${i + 1}`} loading="lazy" className="w-full rounded-md border border-line" />
                ))}
              </div>
            </section>
          )}

          {!!item.tags?.length && (
            <div className="mt-9 flex flex-wrap items-center gap-2 border-t border-line pt-6">
              <Icon name="tag" size={14} className="text-subtle" />
              {item.tags.map((tag: string) => (
                <Link key={tag} href={`/search/?q=${encodeURIComponent(tag)}`} className="chip !py-1 !text-[11px]">{tag}</Link>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
          {links.length > 0 && (
            <div className="card p-4">
              <p className="mb-3 text-[13px] font-bold">{t.common.readMore}</p>
              <div className="space-y-2">
                {links.map((l) => (
                  <a key={l.label} href={l.href} target={String(l.href).startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                    className="flex items-center gap-2.5 rounded-sm border border-line px-3 py-2 text-[12.5px] text-muted transition-colors hover:border-brand-400 hover:text-brand-600">
                    <Icon name={l.icon} size={14} /><span className="flex-1">{l.label}</span><Icon name="external" size={12} />
                  </a>
                ))}
              </div>
            </div>
          )}

          {!!item.technologies?.length && (
            <div className="card p-4">
              <p className="mb-3 text-[13px] font-bold">{t.common.technologies}</p>
              <div className="flex flex-wrap gap-1.5">
                {item.technologies.map((tech: string) => (
                  <span key={tech} className="rounded-full bg-line/60 px-2 py-1 font-mono text-[10px] text-muted" dir="ltr">{tech}</span>
                ))}
              </div>
            </div>
          )}

          {toc.length > 1 && (
            <nav aria-label={t.common.readMore} className="card p-4 text-[13px]">
              <p className="mb-3 flex items-center gap-2 font-bold"><Icon name="list" size={15} className="text-brand-600" />{t.common.readMore}</p>
              <ul className="space-y-1 border-s border-line ps-3">
                {toc.map((h) => (
                  <li key={h.id} style={{ paddingInlineStart: (h.level - 1) * 8 }}>
                    <a href={`#${h.id}`} className="block py-1 leading-6 text-muted transition-colors hover:text-brand-600">{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <Link href={`${meta.base}/`} className="btn-secondary btn-sm w-full">
            <Icon name="arrow" size={13} className="rotate-180 flip-x" />{t.common.back}
          </Link>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="mb-6 text-lg font-extrabold">{t.project.relatedProjects}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ContentCard key={r.slug} item={r} kind={kind} />)}
          </div>
        </section>
      )}
    </article>
  );
}
