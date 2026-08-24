'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useI18n, type Locale } from '@/i18n/LocaleProvider';
import { autocomplete, type SearchHit } from '@/lib/search';
import { site } from '@/lib/content';

const NAV = [
  { href: '/', key: 'home', icon: 'home' },
  { href: '/about/', key: 'about', icon: 'user' },
  { href: '/projects/', key: 'projects', icon: 'layers' },
  { href: '/research/', key: 'research', icon: 'flask' },
  { href: '/articles/', key: 'articles', icon: 'book' },
  { href: '/programs/', key: 'programs', icon: 'cpu' },
  { href: '/resources/', key: 'resources', icon: 'folder' },
  { href: '/achievements/', key: 'achievements', icon: 'star' },
  { href: '/learning/', key: 'learning', icon: 'chart' },
] as const;

const PRIMARY = ['/', '/about/', '/projects/', '/research/', '/articles/'];

export function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [showHits, setShowHits] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); setMore(false); setShowHits(false); }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); boxRef.current?.querySelector('input')?.focus(); }
      if (e.key === 'Escape') { setShowHits(false); setMore(false); }
    };
    const onClick = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setShowHits(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, []);

  useEffect(() => { setHits(autocomplete(q, locale)); }, [q, locale]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setShowHits(false);
    router.push(`/search/?q=${encodeURIComponent(q)}`);
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const label = (k: string) => (t.nav as Record<string, string>)[k];
  const secondary = NAV.filter((n) => !PRIMARY.includes(n.href));

  return (
    <header className={`sticky top-0 z-50 border-b transition-all ${scrolled ? 'glass border-line shadow-sm' : 'border-transparent bg-bg'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-brand-600 focus:px-3 focus:py-2 focus:text-sm focus:text-white">
        {t.common.skipToContent}
      </a>

      <div className="container-page flex h-16 items-center gap-2">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={site.brand.en}>
          <span className="grid h-9 w-9 place-items-center rounded-md text-[13px] font-black text-white shadow-glow"
            style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
            {site.brand.short}
          </span>
          <span className="hidden flex-col leading-none sm:flex">
            <span className="text-[14px] font-extrabold tracking-tight">{locale === 'fa' ? site.brand.fa : site.brand.en}</span>
            <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-subtle">AI · ML · Research</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label={t.nav.menu}>
          {NAV.filter((n) => PRIMARY.includes(n.href)).map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? 'page' : undefined}
              className={`rounded-sm px-3 py-2 text-[13px] font-semibold transition-colors ${
                isActive(n.href) ? 'bg-brand-500/10 text-brand-600' : 'text-muted hover:bg-line/40 hover:text-fg'}`}>
              {label(n.key)}
            </Link>
          ))}
          <div className="relative">
            <button onClick={() => setMore((m) => !m)} aria-expanded={more} aria-haspopup="menu"
              className={`flex items-center gap-1 rounded-sm px-3 py-2 text-[13px] font-semibold transition-colors ${
                secondary.some((s) => isActive(s.href)) ? 'bg-brand-500/10 text-brand-600' : 'text-muted hover:bg-line/40 hover:text-fg'}`}>
              {t.common.all}<Icon name="chevron" size={13} className={`transition-transform ${more ? 'rotate-90' : ''}`} />
            </button>
            {more && (
              <div role="menu" className="absolute start-0 top-11 z-50 w-56 overflow-hidden rounded-md border border-line bg-elevated shadow-lg animate-fade-up">
                {secondary.map((n) => (
                  <Link key={n.href} href={n.href} role="menuitem"
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-muted hover:bg-line/40 hover:text-fg">
                    <Icon name={n.icon} size={15} />{label(n.key)}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div ref={boxRef} className="relative ms-auto hidden max-w-[15rem] flex-1 md:block">
          <form onSubmit={submit} role="search">
            <Icon name="search" size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setShowHits(true); }} onFocus={() => setShowHits(true)}
              placeholder={t.common.search} aria-label={t.common.search} className="input h-9 ps-9 pe-12 text-[13px]" />
            <kbd className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-subtle">⌘K</kbd>
          </form>
          {showHits && q.trim().length > 1 && (
            <div className="absolute inset-x-0 top-11 z-50 overflow-hidden rounded-md border border-line bg-elevated shadow-lg animate-fade-up">
              {hits.length ? hits.map((h) => (
                <Link key={h.id} href={h.href} className="flex items-center gap-2.5 px-3 py-2.5 text-[13px] hover:bg-line/40">
                  <Icon name={KIND_ICON[h.kind]} size={14} className="shrink-0 text-subtle" />
                  <span className="min-w-0 flex-1 truncate">{locale === 'fa' ? h.title.fa : h.title.en}</span>
                  {h.draft && <span className="badge-warning shrink-0">{t.common.draft}</span>}
                </Link>
              )) : (
                <p className="px-3 py-4 text-center text-[12px] text-subtle">{t.common.noResults}</p>
              )}
              <Link href={`/search/?q=${encodeURIComponent(q)}`} className="block border-t border-line px-3 py-2.5 text-center text-[12px] font-semibold text-brand-600 hover:bg-brand-500/8">
                {t.common.viewAll}
              </Link>
            </div>
          )}
        </div>

        <div className="ms-auto flex items-center gap-1 md:ms-0">
          <Link href="/assistant/" className="icon-btn hidden sm:inline-flex" title={t.nav.assistant} aria-label={t.nav.assistant}>
            <Icon name="sparkles" size={17} />
          </Link>
          <LanguageToggle />
          <ThemeToggle />
          <Link href="/contact/" className="btn-primary btn-sm hidden lg:inline-flex">{t.nav.contact}</Link>
          <button onClick={() => setOpen((o) => !o)} className="icon-btn lg:hidden" aria-expanded={open} aria-label={t.nav.menu}>
            <Icon name={open ? 'close' : 'menu'} size={18} />
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-surface lg:hidden animate-fade-up">
          <div className="container-page py-3">
            <form onSubmit={submit} role="search" className="relative mb-3 md:hidden">
              <Icon name="search" size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.common.search} aria-label={t.common.search} className="input ps-9" />
            </form>
            <nav className="grid grid-cols-2 gap-1.5" aria-label={t.nav.menu}>
              {NAV.map((n) => (
                <Link key={n.href} href={n.href}
                  className={`flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-[13px] font-semibold ${
                    isActive(n.href) ? 'bg-brand-500/10 text-brand-600' : 'text-muted hover:bg-line/40'}`}>
                  <Icon name={n.icon} size={16} />{label(n.key)}
                </Link>
              ))}
              <Link href="/assistant/" className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-[13px] font-semibold text-muted hover:bg-line/40">
                <Icon name="sparkles" size={16} />{t.nav.assistant}
              </Link>
              <Link href="/contact/" className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-[13px] font-semibold text-muted hover:bg-line/40">
                <Icon name="mail" size={16} />{t.nav.contact}
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}

export const KIND_ICON: Record<string, string> = {
  project: 'layers', research: 'flask', article: 'book', program: 'cpu', resource: 'folder', achievement: 'star',
};

function LanguageToggle() {
  const { locale, setLocale, t } = useI18n();
  const next: Locale = locale === 'fa' ? 'en' : 'fa';
  return (
    <button onClick={() => setLocale(next)} className="icon-btn w-auto gap-1.5 px-2 text-[11px] font-bold"
      title={`${t.common.language}: ${locale === 'fa' ? 'فارسی' : 'English'}`}
      aria-label={`${t.common.language} — ${locale === 'fa' ? 'switch to English' : 'تغییر به فارسی'}`}>
      <Icon name="globe" size={15} />
      <span className="font-mono uppercase">{next}</span>
    </button>
  );
}

type Mode = 'light' | 'dark' | 'system';

function ThemeToggle() {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>('system');
  useEffect(() => { setMode((localStorage.getItem('site-theme') as Mode) || 'system'); }, []);

  const apply = (m: Mode) => {
    localStorage.setItem('site-theme', m);
    setMode(m);
    const dark = m === 'dark' || (m === 'system' && matchMedia('(prefers-color-scheme:dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  };

  const nextMode: Record<Mode, Mode> = { light: 'dark', dark: 'system', system: 'light' };
  const icon = mode === 'light' ? 'sun' : mode === 'dark' ? 'moon' : 'monitor';
  const name = mode === 'light' ? t.common.light : mode === 'dark' ? t.common.dark : t.common.system;

  return (
    <button onClick={() => apply(nextMode[mode])} className="icon-btn" title={`${t.common.theme}: ${name}`} aria-label={`${t.common.theme} — ${name}`}>
      <Icon name={icon} size={17} />
    </button>
  );
}
