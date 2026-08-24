'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ThemeToggle } from '@/components/ui/Theme';
import { api } from '@/lib/client';
import type { SessionUser } from '@/lib/auth';

const NAV = [
  { href: '/', label: 'خانه', icon: 'home' },
  { href: '/about', label: 'درباره', icon: 'user' },
  { href: '/projects', label: 'پروژه‌ها', icon: 'layers' },
  { href: '/research', label: 'تحقیقات', icon: 'flask' },
  { href: '/articles', label: 'مقالات', icon: 'book' },
  { href: '/programs', label: 'ابزارها', icon: 'cpu' },
  { href: '/downloads', label: 'منابع', icon: 'download' },
];

type Suggestion = { label: string; kind: string; href: string };

export function Navbar({ user, unread = 0 }: { user: SessionUser | null; unread?: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [showSug, setShowSug] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); setMenu(false); setShowSug(false); }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); boxRef.current?.querySelector('input')?.focus(); }
    };
    const onClick = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setShowSug(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) { setSugs([]); return; }
    const t = setTimeout(async () => {
      try { setSugs(await api<Suggestion[]>(`/api/search/autocomplete?q=${encodeURIComponent(q)}`)); } catch { /* ignore */ }
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setShowSug(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className={`sticky top-0 z-50 border-b transition-all ${scrolled ? 'glass border-line shadow-sm' : 'border-transparent bg-bg'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-brand-600 focus:px-3 focus:py-2 focus:text-sm focus:text-white">
        پرش به محتوای اصلی
      </a>
      <div className="container-page flex h-16 items-center gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="کاوش، صفحه اصلی">
          <span className="relative grid h-9 w-9 place-items-center rounded-md text-white shadow-glow"
            style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
            <Icon name="sparkles" size={18} />
          </span>
          <span className="hidden flex-col leading-none sm:flex">
            <span className="text-[15px] font-extrabold tracking-tight">کاوش</span>
            <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-subtle">Research Platform</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="ناوبری اصلی">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? 'page' : undefined}
              className={`rounded-sm px-3 py-2 text-[13px] font-semibold transition-colors ${
                isActive(n.href) ? 'bg-brand-500/10 text-brand-600' : 'text-muted hover:bg-line/40 hover:text-fg'}`}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div ref={boxRef} className="relative ms-auto hidden max-w-xs flex-1 md:block">
          <form onSubmit={submit} role="search">
            <Icon name="search" size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
            <input
              value={q} onChange={(e) => { setQ(e.target.value); setShowSug(true); }} onFocus={() => setShowSug(true)}
              placeholder="جست‌وجو در کاوش…" aria-label="جست‌وجو" className="input h-9 ps-9 pe-12 text-[13px]" />
            <kbd className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-subtle">⌘K</kbd>
          </form>
          {showSug && sugs.length > 0 && (
            <div className="absolute inset-x-0 top-11 z-50 overflow-hidden rounded-md border border-line bg-elevated shadow-lg animate-fade-up">
              {sugs.map((s, i) => (
                <Link key={i} href={s.href} className="flex items-center gap-2.5 px-3 py-2.5 text-[13px] hover:bg-line/40">
                  <Icon name={s.kind === 'TAG' ? 'tag' : 'file'} size={14} className="shrink-0 text-subtle" />
                  <span className="min-w-0 flex-1 truncate">{s.label}</span>
                  <span className="shrink-0 text-[10px] text-subtle">{s.kind}</span>
                </Link>
              ))}
              <Link href={`/search?q=${encodeURIComponent(q)}`} className="block border-t border-line px-3 py-2.5 text-center text-[12px] font-semibold text-brand-600 hover:bg-brand-500/8">
                دیدن همه‌ی نتایج برای «{q}»
              </Link>
            </div>
          )}
        </div>

        <div className="ms-auto flex items-center gap-1 md:ms-0">
          <Link href="/assistant" className="icon-btn relative hidden sm:inline-flex" title="دستیار هوشمند" aria-label="دستیار هوشمند">
            <Icon name="sparkles" size={17} />
            <span className="absolute inset-0 rounded-sm ring-1 ring-brand-500/30 animate-pulse-ring" aria-hidden />
          </Link>
          <ThemeToggle />
          {user ? (
            <div className="relative">
              <Link href="/dashboard/notifications" className="icon-btn relative" aria-label={`اعلان‌ها${unread ? `، ${unread} خوانده‌نشده` : ''}`}>
                <Icon name="bell" size={17} />
                {unread > 0 && <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-danger ring-2 ring-bg" />}
              </Link>
            </div>
          ) : null}

          {user ? (
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu"
                className="flex items-center gap-2 rounded-sm border border-line px-2 py-1.5 text-xs font-semibold hover:border-brand-400">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-500/15 text-[10px] font-bold text-brand-600">
                  {user.name.charAt(0)}
                </span>
                <span className="hidden max-w-[7rem] truncate sm:inline">{user.name}</span>
              </button>
              {menu && (
                <div role="menu" className="absolute end-0 top-11 z-50 w-56 overflow-hidden rounded-md border border-line bg-elevated shadow-lg animate-fade-up">
                  <div className="border-b border-line px-3.5 py-3">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1">{user.roles.map((r) => <span key={r} className="badge-brand">{r}</span>)}</div>
                  </div>
                  <MenuLink href="/dashboard" icon="grid">پنل کاربری</MenuLink>
                  <MenuLink href="/dashboard/bookmarks" icon="bookmark">ذخیره‌شده‌ها</MenuLink>
                  <MenuLink href="/dashboard/history" icon="history">تاریخچه مطالعه</MenuLink>
                  <MenuLink href="/dashboard/settings" icon="settings">تنظیمات حساب</MenuLink>
                  {user.roles.includes('ADMIN') && <MenuLink href="/secure-control-area" icon="shield">پنل مدیریت</MenuLink>}
                  <form action="/api/auth/logout" method="post">
                    <button type="submit" className="flex w-full items-center gap-2.5 border-t border-line px-3.5 py-2.5 text-start text-[13px] text-danger hover:bg-danger/8">
                      <Icon name="logout" size={15} />خروج از حساب
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="btn-ghost btn-sm">ورود</Link>
              <Link href="/register" className="btn-primary btn-sm">ثبت‌نام</Link>
            </div>
          )}

          <button onClick={() => setOpen((o) => !o)} className="icon-btn lg:hidden" aria-expanded={open} aria-label="منو">
            <Icon name={open ? 'close' : 'menu'} size={18} />
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-surface lg:hidden animate-fade-up">
          <div className="container-page py-3">
            <form onSubmit={submit} role="search" className="relative mb-3 md:hidden">
              <Icon name="search" size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو…" aria-label="جست‌وجو" className="input ps-9" />
            </form>
            <nav className="grid grid-cols-2 gap-1.5" aria-label="ناوبری موبایل">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href}
                  className={`flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-sm font-semibold ${
                    isActive(n.href) ? 'bg-brand-500/10 text-brand-600' : 'text-muted hover:bg-line/40'}`}>
                  <Icon name={n.icon} size={16} />{n.label}
                </Link>
              ))}
              <Link href="/assistant" className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-sm font-semibold text-muted hover:bg-line/40">
                <Icon name="sparkles" size={16} />دستیار هوشمند
              </Link>
            </nav>
            {!user && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/login" className="btn-secondary">ورود</Link>
                <Link href="/register" className="btn-primary">ثبت‌نام</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: string; children: React.ReactNode }) {
  return (
    <Link href={href} role="menuitem" className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-muted hover:bg-line/40 hover:text-fg">
      <Icon name={icon} size={15} />{children}
    </Link>
  );
}
