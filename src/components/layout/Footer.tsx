'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n/LocaleProvider';
import { site } from '@/lib/content';

export function Footer() {
  const { t, locale, pick } = useI18n();
  const year = new Date().getFullYear();

  const socials = [
    { href: site.owner.github, icon: 'github', label: 'GitHub' },
    { href: site.owner.linkedin, icon: 'users', label: 'LinkedIn' },
    { href: site.owner.scholar, icon: 'book', label: 'Google Scholar' },
    { href: site.owner.x, icon: 'globe', label: 'X' },
    { href: site.owner.email ? `mailto:${site.owner.email}` : '', icon: 'mail', label: 'Email' },
  ].filter((s) => s.href);

  const cols = [
    { title: t.footer.quickLinks, links: [
      { href: '/about/', label: t.nav.about },
      { href: '/learning/', label: t.nav.learning },
      { href: '/achievements/', label: t.nav.achievements },
      { href: '/contact/', label: t.nav.contact },
    ]},
    { title: t.footer.content, links: [
      { href: '/projects/', label: t.nav.projects },
      { href: '/research/', label: t.nav.research },
      { href: '/articles/', label: t.nav.articles },
      { href: '/programs/', label: t.nav.programs },
      { href: '/resources/', label: t.nav.resources },
    ]},
    { title: t.nav.search, links: [
      { href: '/search/', label: t.common.search },
      { href: '/assistant/', label: t.nav.assistant },
      { href: '/sitemap.xml', label: 'Sitemap' },
    ]},
  ];

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-md text-[13px] font-black text-white"
                style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                {site.brand.short}
              </span>
              <div>
                <p className="text-sm font-extrabold">{pick(site.owner.name)}</p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-subtle">{t.footer.tagline}</p>
              </div>
            </div>
            <p className="mt-4 max-w-xs text-[13px] leading-7 text-muted">{pick(site.owner.intro)}</p>
            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socials.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
                    className="icon-btn border border-line" aria-label={s.label} title={s.label}>
                    <Icon name={s.icon} size={16} />
                  </a>
                ))}
              </div>
            )}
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
          <p>© {locale === 'fa' ? year.toLocaleString('fa-IR', { useGrouping: false }) : year} {pick(site.owner.name)} — {t.footer.rights}</p>
          <div className="flex flex-wrap items-center gap-4">
            <a href={`${site.owner.github}/alihosini13920628313-cpu.github.io`} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-brand-600">
              <Icon name="github" size={13} />{t.footer.sourceCode}
            </a>
            <span className="hidden sm:inline">{t.footer.builtWith}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
