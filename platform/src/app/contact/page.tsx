import { PageHeader } from '@/components/content/PageHeader';
import { ContactForm } from '@/components/forms/ContactForm';
import { Icon } from '@/components/ui/Icon';
import { siteDefaults as S } from '@/lib/site';

export const metadata = {
  title: 'تماس', description: 'ارتباط با تیم کاوش برای همکاری، پرسش‌های پژوهشی و پیشنهادها.',
  alternates: { canonical: '/contact' },
};

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="تماس با من" icon="mail"
        description="برای همکاری پژوهشی، پرسش درباره‌ی پروژه‌ها یا پیشنهاد محتوا پیام بفرستید." />
      <div className="container-page section grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <ContactForm />
        <aside className="space-y-4">
          {[
            { icon: 'mail', label: 'ایمیل', value: S.owner.email, href: `mailto:${S.owner.email}` },
            { icon: 'github', label: 'GitHub', value: 'مشاهده مخازن', href: S.owner.github },
            { icon: 'globe', label: 'موقعیت', value: S.owner.location },
          ].map((c) => (
            <div key={c.label} className="card flex items-center gap-3.5 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600"><Icon name={c.icon} size={17} /></span>
              <div className="min-w-0">
                <p className="text-[11px] text-subtle">{c.label}</p>
                {c.href ? <a href={c.href} className="link text-[13px] font-semibold" dir="ltr">{c.value}</a> : <p className="text-[13px] font-semibold">{c.value}</p>}
              </div>
            </div>
          ))}
          <div className="rounded-md border border-line bg-surface p-4 text-[12px] leading-7 text-muted">
            <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-fg"><Icon name="shield" size={13} />حریم خصوصی</p>
            پیام شما فقط برای پاسخ‌گویی استفاده می‌شود. نشانی IP تنها به‌صورت هش‌شده و برای جلوگیری از هرزنامه ذخیره می‌شود.
          </div>
        </aside>
      </div>
    </>
  );
}
