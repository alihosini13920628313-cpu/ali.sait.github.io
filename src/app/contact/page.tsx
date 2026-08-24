'use client';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/content/Cards';
import { useI18n } from '@/i18n/LocaleProvider';
import { site } from '@/lib/content';

/**
 * Contact — no fake form.
 * A static site has no server to receive submissions, so instead of a form that
 * silently does nothing, real working channels are offered.
 */
export default function Page() {
  const { t, pick } = useI18n();

  const channels = [
    site.owner.email && { icon: 'mail', label: t.contact.viaEmail, value: site.owner.email, href: `mailto:${site.owner.email}` },
    site.owner.github && { icon: 'github', label: t.contact.viaGithub, value: site.owner.github.replace('https://', ''), href: site.owner.github },
    site.owner.linkedin && { icon: 'users', label: 'LinkedIn', value: site.owner.linkedin.replace('https://', ''), href: site.owner.linkedin },
    site.owner.x && { icon: 'globe', label: 'X', value: site.owner.x.replace('https://', ''), href: site.owner.x },
  ].filter(Boolean) as { icon: string; label: string; value: string; href: string }[];

  return (
    <>
      <PageHeader eyebrow="Contact" title={t.contact.title} description={t.contact.subtitle} icon="mail" />

      <div className="container-page section grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-start gap-3.5 rounded-md border border-warning/40 bg-warning/8 p-4">
            <Icon name="info" size={18} className="mt-0.5 shrink-0 text-warning" />
            <div>
              <p className="text-[13.5px] font-bold">{t.contact.noBackendTitle}</p>
              <p className="mt-1.5 text-[12.5px] leading-7 text-muted">{t.contact.noBackendBody}</p>
            </div>
          </div>

          {channels.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {channels.map((c) => (
                <a key={c.label} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                  className="card card-hover flex items-center gap-3.5 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-white"
                    style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                    <Icon name={c.icon} size={19} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold">{c.label}</span>
                    <span className="block truncate font-mono text-[11px] text-subtle" dir="ltr">{c.value}</span>
                  </span>
                  <Icon name="external" size={14} className="ms-auto shrink-0 text-subtle" />
                </a>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-line/50 text-subtle"><Icon name="mail" size={22} /></span>
              <p className="font-semibold">{t.empty.hint}</p>
              <p className="font-mono text-[11px] text-subtle" dir="ltr">data/site.json → owner.email / owner.linkedin</p>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">{pick(site.owner.name)}</h2>
            <dl className="space-y-2.5 text-[12.5px]">
              <div className="flex justify-between gap-3"><dt className="text-muted">{t.about.status}</dt><dd className="text-end font-semibold">{pick(site.owner.status)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">{t.about.location}</dt><dd className="font-semibold">{pick(site.owner.location)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">{t.about.languages}</dt><dd className="font-semibold">{pick(site.owner.languages).join(' · ')}</dd></div>
            </dl>
          </div>

          <div className="rounded-md border border-line bg-surface p-4 text-[12px] leading-7 text-muted">
            <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-fg"><Icon name="shield" size={13} />Privacy</p>
            {pick({
              fa: 'این سایت هیچ کوکی ردیابی، اسکریپت تبلیغاتی یا سرویس تحلیلی شخص ثالثی ندارد. تنها چیزی که ذخیره می‌شود، انتخاب زبان و حالت نمایش شماست که در مرورگر خودتان می‌ماند.',
              en: 'This site uses no tracking cookies, ad scripts or third-party analytics. The only thing stored is your language and theme preference, kept in your own browser.',
            })}
          </div>
        </aside>
      </div>
    </>
  );
}
