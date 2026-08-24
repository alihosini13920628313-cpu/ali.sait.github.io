import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { siteDefaults as S } from '@/lib/site';

const cols = [
  {
    title: 'کاوش',
    links: [
      { href: '/about', label: 'درباره من' },
      { href: '/assistant', label: 'دستیار هوشمند' },
      { href: '/search', label: 'جست‌وجوی پیشرفته' },
      { href: '/contact', label: 'تماس' },
    ],
  },
  {
    title: 'محتوا',
    links: [
      { href: '/articles', label: 'مقالات' },
      { href: '/research', label: 'تحقیقات' },
      { href: '/projects', label: 'پروژه‌ها' },
      { href: '/programs', label: 'برنامه‌ها و ابزارها' },
      { href: '/downloads', label: 'مرکز دانلود' },
    ],
  },
  {
    title: 'حساب',
    links: [
      { href: '/login', label: 'ورود' },
      { href: '/register', label: 'ثبت‌نام' },
      { href: '/dashboard', label: 'پنل کاربری' },
      { href: '/dashboard/bookmarks', label: 'ذخیره‌شده‌ها' },
    ],
  },
  {
    title: 'قوانین',
    links: [
      { href: '/privacy', label: 'حریم خصوصی' },
      { href: '/terms', label: 'شرایط استفاده' },
      { href: '/sitemap.xml', label: 'نقشه سایت' },
      { href: '/rss.xml', label: 'خوراک RSS' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-md text-white"
                style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                <Icon name="sparkles" size={18} />
              </span>
              <div>
                <p className="text-sm font-extrabold">{S.brand}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">{S.brandEn}</p>
              </div>
            </div>
            <p className="mt-4 max-w-xs text-[13px] leading-7 text-muted">{S.intro}</p>
            <div className="mt-5 flex gap-2">
              {[
                { href: S.owner.github, icon: 'github', label: 'GitHub' },
                { href: S.owner.linkedin, icon: 'users', label: 'LinkedIn' },
                { href: S.owner.scholar, icon: 'book', label: 'Google Scholar' },
                { href: `mailto:${S.owner.email}`, icon: 'mail', label: 'ایمیل' },
              ].map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer nofollow"
                  className="icon-btn border border-line" aria-label={s.label} title={s.label}>
                  <Icon name={s.icon} size={16} />
                </a>
              ))}
            </div>
          </div>

          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="mb-3.5 text-[13px] font-bold">{c.title}</h2>
              <ul className="space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[13px] text-muted transition-colors hover:text-brand-600">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-line pt-6 text-[12px] text-subtle sm:flex-row">
          <p>© {new Date().getFullYear()} {S.owner.name} — تمام حقوق محفوظ است.</p>
          <p className="flex items-center gap-1.5">
            <Icon name="shield" size={13} />
            ساخته‌شده با Next.js، Prisma و موتور پیشنهاد اختصاصی کاوش
          </p>
        </div>
      </div>
    </footer>
  );
}
