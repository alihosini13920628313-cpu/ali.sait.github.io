import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { Accordion } from '@/components/ui/Primitives';
import { Breadcrumbs } from '@/components/ui/Static';
import { ContentCard, SectionHeader } from '@/components/content/ContentCard';
import {
  ContentGate, EngagementBar, ReaderControls, ReadingProgressBar, ReadingTracker, TableOfContents,
} from '@/components/content/Reader';
import { getContent, type ContentType } from '@/lib/content';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { renderMarkdown } from '@/lib/markdown';
import { similarTo } from '@/lib/recommend';
import { compact, dateLong, bytes, typeLabel } from '@/lib/format';
import { env } from '@/lib/env';

type Params = { slug: string };

export async function buildDetailMetadata(type: ContentType, slug: string, base: string): Promise<Metadata> {
  const c = await getContent(type, slug, null);
  if (!c) return { title: 'یافت نشد' };
  const url = `${base}/${slug}`;
  return {
    title: c.metaTitle || c.title,
    description: c.metaDescription || c.excerpt,
    keywords: c.keywords ?? undefined,
    alternates: { canonical: c.canonicalUrl || url },
    openGraph: {
      type: type === 'ARTICLE' || type === 'RESEARCH' ? 'article' : 'website',
      title: c.metaTitle || c.title, description: c.metaDescription || c.excerpt, url,
      publishedTime: c.publishedAt?.toISOString(), modifiedTime: c.updatedAt?.toISOString(),
      tags: c.tags, images: [{ url: '/og.svg', width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title: c.title, description: c.excerpt },
  };
}

const SECTION_LABELS: Record<string, string> = {
  abstract: 'چکیده', introduction: 'مقدمه', methodology: 'روش‌شناسی', experiments: 'آزمایش‌ها',
  results: 'نتایج', discussion: 'بحث', conclusion: 'نتیجه‌گیری',
};

export async function ContentDetail({ type, slug, base, crumbLabel }: { type: ContentType; slug: string; base: string; crumbLabel: string }) {
  const user = await getCurrentUser();
  const c = await getContent(type, slug, user);
  if (!c) notFound();

  const [bookmark, like, similar] = await Promise.all([
    user ? prisma.bookmark.findUnique({ where: { userId_contentId: { userId: user.id, contentId: c.id } } }) : null,
    user ? prisma.like.findUnique({ where: { userId_contentId: { userId: user.id, contentId: c.id } } }) : null,
    similarTo(c.id, 4),
  ]);

  const { html, toc } = renderMarkdown(c.body);
  const p = c.payload ?? {};
  const t = typeLabel[type];

  // Research structured sections
  const researchSections = type === 'RESEARCH'
    ? Object.entries(SECTION_LABELS).filter(([k]) => typeof p[k] === 'string' && p[k]).map(([k, label]) => ({ key: k, label, html: renderMarkdown(p[k]).html }))
    : [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': type === 'RESEARCH' ? 'ScholarlyArticle' : type === 'PROJECT' || type === 'PROGRAM' ? 'SoftwareApplication' : 'Article',
        headline: c.title, name: c.title, description: c.excerpt,
        datePublished: c.publishedAt?.toISOString(), dateModified: c.updatedAt?.toISOString(),
        author: { '@type': 'Person', name: c.authorName },
        keywords: c.tags.join(', '), inLanguage: 'fa-IR',
        url: `${env.SITE_URL}${base}/${slug}`,
        ...(type === 'PROGRAM' || type === 'PROJECT' ? { applicationCategory: 'DeveloperApplication', softwareVersion: c.version, operatingSystem: (p.platforms ?? []).join(', ') } : {}),
        ...(c.visibility === 'AUTHENTICATED' ? { isAccessibleForFree: false, hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.prose-kavosh' } } : { isAccessibleForFree: true }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: env.SITE_URL },
          { '@type': 'ListItem', position: 2, name: crumbLabel, item: `${env.SITE_URL}${base}` },
          { '@type': 'ListItem', position: 3, name: c.title },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ReadingProgressBar />
      <ReadingTracker contentId={c.id} />

      <article className="container-page py-8 sm:py-12">
        <Breadcrumbs items={[{ label: 'خانه', href: '/' }, { label: crumbLabel, href: base }, { label: c.title }]} />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0">
            {/* Header */}
            <header className="mb-8">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="badge-brand"><Icon name={t.icon} size={11} />{t.fa}</span>
                {c.category && <Link href={`${base}?category=${c.categorySlug}`} className="badge-muted hover:text-brand-600">{c.category}</Link>}
                {c.visibility === 'AUTHENTICATED' && <span className="badge-warning"><Icon name="lock" size={10} />ویژه اعضا</span>}
                {c.status !== 'PUBLISHED' && <span className="badge-danger">{c.status}</span>}
                <span className="badge-muted font-mono">{c.version}</span>
              </div>

              <h1 className="text-2xl font-extrabold leading-[1.5] text-balance sm:text-[2rem]">{c.title}</h1>
              {c.subtitle && <p className="mt-2.5 text-base text-muted">{c.subtitle}</p>}
              <p className="lead mt-4">{c.excerpt}</p>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3.5 text-[12px] text-muted tabular">
                <span className="flex items-center gap-1.5"><Icon name="user" size={13} />{c.authorName}</span>
                <span className="flex items-center gap-1.5"><Icon name="clock" size={13} />{dateLong(c.publishedAt)}</span>
                <span className="flex items-center gap-1.5"><Icon name="book" size={13} />{c.readingTime} دقیقه مطالعه</span>
                <span className="flex items-center gap-1.5"><Icon name="eye" size={13} />{compact(c.views)} بازدید</span>
                {c.updatedAt && <span className="flex items-center gap-1.5"><Icon name="refresh" size={13} />آخرین ویرایش {dateLong(c.updatedAt)}</span>}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <EngagementBar contentId={c.id} initialBookmarked={!!bookmark} initialLiked={!!like} likeCount={c.likeCount} isAuthed={!!user} title={c.title} />
                <ReaderControls />
              </div>
            </header>

            {/* Body */}
            <div className="prose-kavosh" style={{ fontSize: 'calc(1.02rem * var(--reader-scale, 1))' }}>
              {type === 'RESEARCH' && p.abstract && (
                <div className="mb-8 rounded-md border border-brand-500/30 bg-brand-500/6 p-5">
                  <p className="eyebrow mb-2">Abstract · چکیده</p>
                  <p className="text-[14px] leading-8 text-muted">{p.abstract}</p>
                </div>
              )}

              {html && <div dangerouslySetInnerHTML={{ __html: html }} />}

              {researchSections.filter((s) => s.key !== 'abstract').map((s) => (
                <section key={s.key} id={s.key} className="scroll-mt-24">
                  <h2 className="md-h md-h2">{s.label}</h2>
                  <div dangerouslySetInnerHTML={{ __html: s.html }} />
                </section>
              ))}

              {type === 'PROJECT' && <ProjectSections p={p} />}
              {type === 'PROGRAM' && <ProgramSections p={p} />}

              {type === 'RESEARCH' && Array.isArray(p.references) && p.references.length > 0 && !c.gated && (
                <section id="references" className="scroll-mt-24">
                  <h2 className="md-h md-h2">منابع</h2>
                  <ol className="md-list list-decimal" dir="auto">
                    {p.references.map((r: string, i: number) => <li key={i} className="font-mono text-[12.5px] leading-7">{r}</li>)}
                  </ol>
                </section>
              )}
            </div>

            {c.gated && <ContentGate />}

            {/* Files */}
            {!!c.files.length && (
              <section className="mt-10">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold"><Icon name="download" size={18} className="text-brand-600" />فایل‌ها و منابع</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {c.files.map((f: any) => (
                    <div key={f.id} className="card flex items-center gap-3.5 p-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600"><Icon name="file" size={18} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold">{f.title}</p>
                        <p className="text-[11px] text-subtle tabular">{f.kind} · {bytes(f.sizeBytes)} · {compact(f.downloadCount)} دانلود</p>
                      </div>
                      <a href={`/api/downloads/${f.slug}`} className="btn-secondary btn-sm shrink-0">
                        <Icon name="download" size={13} />{user ? 'دانلود' : 'ورود'}
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Tags */}
            {!!c.tags.length && (
              <div className="mt-9 flex flex-wrap items-center gap-2 border-t border-line pt-6">
                <Icon name="tag" size={14} className="text-subtle" />
                {c.tags.map((tag: string, i: number) => (
                  <Link key={tag} href={`/search?tag=${c.tagSlugs[i]}`} className="chip">{tag}</Link>
                ))}
              </div>
            )}

            {/* Version history */}
            {c.revisions.length > 1 && (
              <details className="mt-6 rounded-md border border-line p-4">
                <summary className="cursor-pointer text-[13px] font-semibold">تاریخچه‌ی نسخه‌ها ({c.revisions.length.toLocaleString('fa-IR')})</summary>
                <ul className="mt-3 space-y-2 text-[12px] text-muted">
                  {c.revisions.map((r: any, i: number) => (
                    <li key={i} className="flex items-center gap-3">
                      <span className="badge-muted font-mono">{r.version}</span>
                      <span>{dateLong(r.createdAt)}</span>
                      <span className="text-subtle">{r.note}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-8 lg:sticky lg:top-24 lg:h-fit">
            <TableOfContents toc={[...toc, ...researchSections.filter((s) => s.key !== 'abstract').map((s) => ({ id: s.key, text: s.label, level: 2 }))]} />

            {type === 'PROJECT' && <ProjectLinks p={p} />}
            {type === 'PROGRAM' && <ProgramMeta p={p} version={c.version} />}

            {!!similar.length && (
              <div>
                <p className="mb-3 flex items-center gap-2 text-[13px] font-bold"><Icon name="sparkles" size={15} className="text-accent" />محتوای مشابه</p>
                <div className="space-y-3">
                  {similar.slice(0, 3).map((s) => <ContentCard key={s.id} item={s} compactMode />)}
                </div>
              </div>
            )}
          </aside>
        </div>
      </article>

      {/* Related content */}
      {!!c.related.length && (
        <section className="section border-t border-line">
          <div className="container-page">
            <SectionHeader eyebrow="Related" title="محتوای مرتبط" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {c.related.slice(0, 4).map((r: any) => <ContentCard key={r.id} item={r} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/* ── Type-specific renderers ────────────────────────────── */

function ProjectSections({ p }: { p: any }) {
  return (
    <>
      {!!p.features?.length && (
        <section id="features" className="scroll-mt-24">
          <h2 className="md-h md-h2">ویژگی‌ها</h2>
          <ul className="md-list list-disc">{p.features.map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
        </section>
      )}
      {p.architecture && (
        <section id="architecture" className="scroll-mt-24">
          <h2 className="md-h md-h2">معماری</h2>
          <p className="md-p">{p.architecture}</p>
          <ArchitectureDiagram text={p.architecture} />
        </section>
      )}
      {!!p.challenges?.length && (
        <section id="challenges" className="scroll-mt-24">
          <h2 className="md-h md-h2">چالش‌ها</h2>
          <ul className="md-list list-disc">{p.challenges.map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
        </section>
      )}
      {!!p.roadmap?.length && (
        <section id="roadmap" className="scroll-mt-24">
          <h2 className="md-h md-h2">نقشه‌ی راه</h2>
          <ul className="mt-4 space-y-2.5">
            {p.roadmap.map((r: any, i: number) => (
              <li key={i} className="flex items-center gap-3 rounded-sm border border-line p-3 text-[13px]">
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${r.done ? 'bg-success/15 text-success' : 'bg-line text-subtle'}`}>
                  <Icon name={r.done ? 'check' : 'clock'} size={11} />
                </span>
                <span className={r.done ? 'text-muted line-through' : ''}>{r.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!p.changelog?.length && (
        <section id="changelog" className="scroll-mt-24">
          <h2 className="md-h md-h2">تغییرات نسخه‌ها</h2>
          <div className="mt-4 space-y-3">
            {p.changelog.map((ch: any, i: number) => (
              <div key={i} className="rounded-sm border-s-2 border-brand-500 bg-surface p-3.5">
                <p className="flex items-center gap-2 text-[13px] font-bold"><span className="font-mono text-brand-600">{ch.version}</span><span className="text-[11px] font-normal text-subtle">{ch.date}</span></p>
                <p className="mt-1 text-[13px] text-muted">{ch.notes}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {!!p.faq?.length && (
        <section id="faq" className="scroll-mt-24">
          <h2 className="md-h md-h2">پرسش‌های متداول</h2>
          <div className="mt-4"><Accordion items={p.faq.map((f: any) => ({ q: f.q, a: f.a }))} /></div>
        </section>
      )}
    </>
  );
}

function ArchitectureDiagram({ text }: { text: string }) {
  const steps = text.split('→').map((s) => s.trim()).filter(Boolean);
  if (steps.length < 2) return null;
  return (
    <div className="my-6 flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface p-4" role="img" aria-label="نمودار معماری">
      {steps.map((s, i) => (
        <span key={i} className="flex items-center gap-2">
          <span className="rounded-sm border border-brand-500/40 bg-brand-500/8 px-3 py-1.5 text-[11.5px] font-semibold text-brand-600">{s}</span>
          {i < steps.length - 1 && <Icon name="arrow" size={13} className="flip-x text-subtle" />}
        </span>
      ))}
    </div>
  );
}

function ProjectLinks({ p }: { p: any }) {
  const links = [
    { href: p.github, icon: 'github', label: 'کد منبع در GitHub' },
    { href: p.demo, icon: 'play', label: 'دموی زنده' },
    { href: p.docs, icon: 'book', label: 'مستندات' },
  ].filter((l) => l.href);
  return (
    <div className="card p-4">
      <p className="mb-3 text-[13px] font-bold">پیوندهای پروژه</p>
      <div className="space-y-2">
        {links.map((l) => (
          <a key={l.label} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-sm border border-line px-3 py-2 text-[12.5px] text-muted transition-colors hover:border-brand-400 hover:text-brand-600">
            <Icon name={l.icon} size={14} /><span className="flex-1">{l.label}</span><Icon name="external" size={12} />
          </a>
        ))}
      </div>
      {!!p.tech?.length && (
        <>
          <p className="mb-2 mt-4 text-[12px] font-semibold text-muted">تکنولوژی‌ها</p>
          <div className="flex flex-wrap gap-1.5">
            {p.tech.map((t: string) => <span key={t} className="rounded-full bg-line/60 px-2 py-0.5 font-mono text-[10px]" dir="ltr">{t}</span>)}
          </div>
        </>
      )}
      {p.status && <p className="mt-4 flex items-center gap-2 text-[12px]"><span className="h-2 w-2 rounded-full bg-success" />وضعیت: <strong>{p.status}</strong></p>}
    </div>
  );
}

function ProgramSections({ p }: { p: any }) {
  return (
    <>
      {!!p.features?.length && (
        <section id="features" className="scroll-mt-24">
          <h2 className="md-h md-h2">ویژگی‌ها</h2>
          <ul className="md-list list-disc">{p.features.map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
        </section>
      )}
      {!!p.requirements?.length && (
        <section id="requirements" className="scroll-mt-24">
          <h2 className="md-h md-h2">پیش‌نیازهای سیستم</h2>
          <ul className="md-list list-disc">{p.requirements.map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
        </section>
      )}
      {!!p.changelog?.length && (
        <section id="changelog" className="scroll-mt-24">
          <h2 className="md-h md-h2">تغییرات نسخه‌ها</h2>
          <div className="mt-4 space-y-3">
            {p.changelog.map((ch: any, i: number) => (
              <div key={i} className="rounded-sm border-s-2 border-accent bg-surface p-3.5">
                <p className="flex items-center gap-2 text-[13px] font-bold"><span className="font-mono text-accent">{ch.version}</span><span className="text-[11px] font-normal text-subtle">{ch.date}</span></p>
                <p className="mt-1 text-[13px] text-muted">{ch.notes}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function ProgramMeta({ p, version }: { p: any; version: string }) {
  return (
    <div className="card p-4">
      <p className="mb-3 text-[13px] font-bold">اطلاعات نسخه</p>
      <dl className="space-y-2 text-[12px]">
        <div className="flex justify-between"><dt className="text-muted">نسخه</dt><dd className="font-mono font-semibold">{p.version || version}</dd></div>
        {!!p.platforms?.length && (
          <div className="flex justify-between gap-2"><dt className="text-muted">پلتفرم‌ها</dt><dd className="text-end font-semibold" dir="ltr">{p.platforms.join(' · ')}</dd></div>
        )}
      </dl>
      <div className="mt-4 space-y-2">
        {p.repo && <a href={p.repo} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm w-full"><Icon name="github" size={13} />مخزن کد</a>}
        {p.docs && <Link href={p.docs} className="btn-secondary btn-sm w-full"><Icon name="book" size={13} />مستندات</Link>}
      </div>
    </div>
  );
}
