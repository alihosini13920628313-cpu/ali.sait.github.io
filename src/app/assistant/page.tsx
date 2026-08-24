'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/content/Cards';
import { useI18n } from '@/i18n/LocaleProvider';
import { runSearch } from '@/lib/search';

/**
 * AI Assistant — interface only, deliberately NOT faked.
 *
 * GitHub Pages serves static files and cannot run an AI backend, so instead of
 * pretending, the composer is disabled and clearly labelled. What IS real here:
 * the same question is passed to the working client-side search engine, so the
 * user still gets genuine, useful results from the site's own content.
 *
 * To activate real answers later, implement `POST /api/assistant` on a backend
 * (see platform/ for a working RAG implementation) and replace `askAssistant()`.
 */
const EXAMPLES = {
  fa: [
    'کدام پروژه‌های علی مربوط به یادگیری ماشین هستند؟',
    'یک مقاله درباره هوش مصنوعی برای من پیدا کن.',
    'این پژوهش درباره چیست؟',
    'برای شروع یادگیری پایتون چه منابعی هست؟',
  ],
  en: [
    'Which of Ali’s projects are about machine learning?',
    'Find me an article about artificial intelligence.',
    'What is this research about?',
    'What resources are there for learning Python?',
  ],
};

const PIPELINE = {
  fa: [
    'پرسش کاربر دریافت و نرمال‌سازی می‌شود',
    'پایگاه دانش سایت (پروژه‌ها، پژوهش‌ها، مقالات) جست‌وجو می‌شود',
    'مرتبط‌ترین اسناد انتخاب می‌شوند',
    'پاسخ فقط بر پایه‌ی همان اسناد ساخته می‌شود',
    'منابع به کاربر نمایش داده می‌شود',
  ],
  en: [
    'The question is received and normalized',
    'The site knowledge base (projects, research, articles) is searched',
    'The most relevant documents are selected',
    'An answer is composed strictly from those documents',
    'Sources are shown to the user',
  ],
};

export default function Page() {
  const { t, locale, pick } = useI18n();
  const [q, setQ] = useState('');
  const [submitted, setSubmitted] = useState('');

  const results = submitted ? runSearch(submitted, locale).hits.slice(0, 5) : [];

  return (
    <>
      <PageHeader eyebrow="AI Assistant" title={t.assistant.title} description={t.assistant.subtitle} icon="sparkles" />

      <div className="container-page section grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {/* Honest status banner */}
          <div className="flex items-start gap-3.5 rounded-md border border-warning/40 bg-warning/8 p-4">
            <Icon name="info" size={18} className="mt-0.5 shrink-0 text-warning" />
            <div>
              <p className="text-[13.5px] font-bold">{t.assistant.notConnectedTitle}</p>
              <p className="mt-1.5 text-[12.5px] leading-7 text-muted">{t.assistant.notConnectedBody}</p>
            </div>
          </div>

          {/* Chat shell (visually complete, functionally honest) */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="relative grid h-9 w-9 place-items-center rounded-full text-white"
                style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                <Icon name="sparkles" size={17} />
                <span className="absolute -end-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-subtle ring-2 ring-surface" title="offline" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold">{t.assistant.title}</p>
                <p className="text-[11px] text-subtle">{t.common.comingSoon} · static site</p>
              </div>
            </div>

            <div className="min-h-[220px] space-y-4 p-4">
              {!submitted ? (
                <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-500/10 text-brand-600"><Icon name="sparkles" size={22} /></span>
                  <p className="max-w-sm text-[13px] leading-7 text-muted">{t.assistant.subtitle}</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-row-reverse gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-line text-muted"><Icon name="user" size={14} /></span>
                    <div className="rounded-md bg-brand-500/12 px-4 py-2.5 text-[13.5px] leading-8">{submitted}</div>
                  </div>
                  <div className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white"
                      style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                      <Icon name="search" size={14} />
                    </span>
                    <div className="min-w-0 flex-1 rounded-md border border-line bg-elevated px-4 py-3">
                      <p className="text-[12.5px] leading-7 text-muted">
                        {locale === 'fa'
                          ? 'پاسخ هوشمند هنوز فعال نیست، اما جست‌وجوی سایت این نتایج را برای پرسش شما پیدا کرد:'
                          : 'Intelligent answers are not enabled yet, but the site search found these results for your question:'}
                      </p>
                      {results.length ? (
                        <ul className="mt-3 space-y-1.5">
                          {results.map((r) => (
                            <li key={r.id}>
                              <Link href={r.href} className="flex items-center gap-2 rounded-xs border border-line px-2.5 py-2 text-[12.5px] hover:border-brand-400 hover:text-brand-600">
                                <Icon name="file" size={12} className="shrink-0 text-subtle" />
                                <span className="min-w-0 flex-1 truncate">{pick(r.title)}</span>
                                <span className="shrink-0 font-mono text-[10px] text-subtle">{r.score.toFixed(1)}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-[12.5px] text-subtle">{t.common.noResults}</p>
                      )}
                      <Link href={`/search/?q=${encodeURIComponent(submitted)}`} className="btn-secondary btn-sm mt-3">
                        <Icon name="search" size={13} />{t.assistant.useSearch}
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) setSubmitted(q.trim()); }} className="border-t border-line p-3">
              <div className="relative">
                <input value={q} onChange={(e) => setQ(e.target.value)} className="input pe-12" placeholder={t.assistant.placeholder} aria-label={t.assistant.placeholder} />
                <button type="submit" disabled={!q.trim()} className="btn-primary btn-sm absolute end-1.5 top-1/2 -translate-y-1/2 !px-2.5" aria-label={t.common.search}>
                  <Icon name="send" size={15} />
                </button>
              </div>
              <p className="hint mt-2">
                {locale === 'fa'
                  ? 'در حال حاضر پرسش شما به موتور جست‌وجوی سایت داده می‌شود، نه به یک مدل زبانی.'
                  : 'For now your question is passed to the site search engine, not to a language model.'}
              </p>
            </form>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card p-4">
            <p className="mb-2.5 text-[13px] font-bold">{t.assistant.examples}</p>
            <div className="space-y-1.5">
              {EXAMPLES[locale].map((ex) => (
                <button key={ex} onClick={() => { setQ(ex); setSubmitted(ex); }}
                  className="w-full rounded-xs px-2.5 py-2 text-start text-[12px] leading-6 text-muted transition-colors hover:bg-line/40 hover:text-fg">
                  {ex}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <p className="mb-2.5 flex items-center gap-2 text-[13px] font-bold"><Icon name="info" size={15} className="text-brand-600" />{t.assistant.howItWillWork}</p>
            <ol className="space-y-2 text-[12px] leading-6 text-muted">
              {PIPELINE[locale].map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-500/12 text-[9px] font-bold text-brand-600 tabular">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>

          <Link href="/search/" className="btn-primary w-full"><Icon name="search" size={16} />{t.assistant.useSearch}</Link>
        </aside>
      </div>
    </>
  );
}
