import Link from 'next/link';
import { PageHeader } from '@/components/content/PageHeader';
import { ContentCard } from '@/components/content/ContentCard';
import { Icon } from '@/components/ui/Icon';
import { siteDefaults as S } from '@/lib/site';
import { listContent, siteStats } from '@/lib/content';

export const metadata = {
  title: 'درباره',
  description: `${S.owner.name} — ${S.owner.title}. مسیر یادگیری، مهارت‌ها، حوزه‌های فعالیت و دستاوردها.`,
  alternates: { canonical: '/about' },
};
export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [stats, projects, research] = await Promise.all([
    siteStats(),
    listContent({ type: 'PROJECT', size: 3, sort: 'popular' }),
    listContent({ type: 'RESEARCH', size: 2, sort: 'popular' }),
  ]);

  return (
    <>
      <PageHeader eyebrow="About" title={S.owner.name} description={S.owner.title} icon="user"
        stats={[
          { label: 'پژوهش و مقاله', value: stats.articles + stats.research },
          { label: 'پروژه و ابزار', value: stats.projects + stats.programs },
          { label: 'بازدید محتوا', value: stats.views },
        ]} />

      <div className="container-page section grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-xl font-extrabold">معرفی</h2>
            <dl className="mb-6 grid gap-3 sm:grid-cols-3">
              {[
                { icon: 'star', label: 'وضعیت', value: S.owner.status },
                { icon: 'globe', label: 'محل فعالیت', value: S.owner.location },
                { icon: 'user', label: 'زبان‌ها', value: S.owner.languages.join('، ') },
              ].map((x) => (
                <div key={x.label} className="card flex items-center gap-3 p-3.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600">
                    <Icon name={x.icon} size={15} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] text-subtle">{x.label}</dt>
                    <dd className="truncate text-[12.5px] font-semibold">{x.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <div className="space-y-4 text-[14px] leading-8 text-muted">
              <p>{S.intro}</p>
              <p>
                کاوش حاصل یک باور ساده است: هر چیزی که یاد می‌گیریم وقتی ارزش واقعی پیدا می‌کند که نوشته، مستند و با دیگران به اشتراک گذاشته شود.
                به همین دلیل هر مطلب با ساختار روشن، هر یادداشت پژوهشی با روش و داده، و هر پروژه با معماری، چالش‌ها و کد منتشر می‌شود.
              </p>
              <p>
                این پلتفرم علاوه بر انتشار محتوا، خودش یکی از پروژه‌های من است: موتور جست‌وجوی اختصاصی، موتور پیشنهاد ترکیبی و
                دستیار هوشمند مبتنی بر RAG، همگی از صفر و بدون وابستگی به سرویس بیرونی پیاده‌سازی شده‌اند.
              </p>
            </div>
          </section>

          <section>
            <h2 className="mb-5 text-xl font-extrabold">مسیر یادگیری</h2>
            <ol className="relative space-y-6 border-s-2 border-line ps-6">
              {S.timeline.map((t) => (
                <li key={t.year} className="relative">
                  <span className="absolute -start-[1.9rem] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-brand-500 bg-bg">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  </span>
                  <p className="font-mono text-[11px] font-bold text-brand-600">{t.year}</p>
                  <p className="mt-0.5 text-[14px] font-bold">{t.title}</p>
                  <p className="mt-1 text-[13px] leading-7 text-muted">{t.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="mb-5 text-xl font-extrabold">مسیر و فعالیت‌ها</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {S.achievements.map((a) => (
                <div key={a.title} className="card flex items-start gap-3 p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-warning/12 text-warning"><Icon name="star" size={15} /></span>
                  <div>
                    <p className="text-[13px] font-bold leading-6">{a.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-subtle">{a.year}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-5 text-xl font-extrabold">اهداف</h2>
            <ul className="space-y-2.5">
              {S.goals.map((g) => (
                <li key={g} className="flex items-start gap-2.5 text-[13.5px] leading-7 text-muted">
                  <Icon name="check" size={15} className="mt-1.5 shrink-0 text-success" />{g}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-5 text-xl font-extrabold">نمونه کارها</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              {[...projects.items.slice(0, 2), ...research.items.slice(0, 2)].map((p) => <ContentCard key={p.id} item={p} />)}
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:h-fit">
          <div className="card p-5">
            <h2 className="mb-4 text-[14px] font-extrabold">مهارت‌ها</h2>
            <div className="space-y-3">
              {S.skills.map((s) => (
                <div key={s.name}>
                  <div className="mb-1 flex justify-between text-[11.5px]">
                    <span className="text-muted" dir="ltr">{s.name}</span>
                    <span className="tabular text-subtle">{s.level}٪</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                    <div className="h-full rounded-full" style={{ width: `${s.level}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">حوزه‌های فعالیت</h2>
            <div className="flex flex-wrap gap-1.5">
              {S.focus.map((f) => <span key={f} className="chip !py-1 !text-[11px]" dir="ltr">{f}</span>)}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">تکنولوژی‌ها</h2>
            <div className="flex flex-wrap gap-1.5">
              {S.stack.map((t) => <span key={t} className="rounded-full bg-line/60 px-2 py-1 font-mono text-[10px]" dir="ltr">{t}</span>)}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">ارتباط</h2>
            <div className="space-y-2">
              {[
                { href: `mailto:${S.owner.email}`, icon: 'mail', label: S.owner.email },
                { href: S.owner.github, icon: 'github', label: 'GitHub' },
                { href: S.owner.scholar, icon: 'book', label: 'Google Scholar' },
              ].map((l) => (
                <a key={l.label} href={l.href} className="flex items-center gap-2.5 rounded-sm border border-line px-3 py-2 text-[12.5px] text-muted hover:border-brand-400 hover:text-brand-600" dir="ltr">
                  <Icon name={l.icon} size={14} /><span className="truncate">{l.label}</span>
                </a>
              ))}
              <Link href="/contact" className="btn-primary btn-sm w-full">ارسال پیام</Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
