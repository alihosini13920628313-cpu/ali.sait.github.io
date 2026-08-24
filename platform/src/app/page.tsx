import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { ContentCard, SectionHeader } from '@/components/content/ContentCard';
import { getCurrentUser } from '@/lib/auth';
import { listContent, siteStats, runPublishScheduler } from '@/lib/content';
import { recommendForUser, trending } from '@/lib/recommend';
import { siteDefaults as S } from '@/lib/site';
import { compact } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  await runPublishScheduler();
  const user = await getCurrentUser();

  const [stats, featuredProjects, featuredResearch, popularArticles, latest, newProjects, reco, hot] = await Promise.all([
    siteStats(),
    listContent({ type: 'PROJECT', featured: true, size: 3 }),
    listContent({ type: 'RESEARCH', size: 3, sort: 'trending' }),
    listContent({ type: 'ARTICLE', size: 3, sort: 'popular' }),
    listContent({ size: 5, sort: 'newest' }),
    listContent({ type: 'PROJECT', size: 4, sort: 'newest' }),
    recommendForUser({ userId: user?.id, limit: 4 }),
    trending(4),
  ]);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 aurora" aria-hidden />
        <div className="absolute inset-0 grid-backdrop" aria-hidden />
        <div className="container-page relative py-16 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
            <div className="animate-fade-up">
              <span className="badge-brand mb-5 gap-2 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                پلتفرم پژوهش و نوآوری · نسخه ۲٫۰
              </span>
              <h1 className="text-3xl font-extrabold leading-[1.35] text-balance sm:text-4xl lg:text-[2.9rem]">
                جایی که <span className="gradient-text">پژوهش</span>، کد و
                <br className="hidden sm:block" /> دانش به هم می‌رسند
              </h1>
              <p className="lead mt-5 max-w-xl text-pretty">{S.intro}</p>

              <p className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                <span className="badge-muted gap-1.5"><Icon name="user" size={11} />{S.owner.name}</span>
                <span className="badge-muted gap-1.5"><Icon name="star" size={11} />{S.owner.status}</span>
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/research" className="btn-primary btn-lg">
                  <Icon name="flask" size={18} />کاوش در تحقیقات
                </Link>
                <Link href="/assistant" className="btn-secondary btn-lg">
                  <Icon name="sparkles" size={18} />گفتگو با دستیار هوشمند
                </Link>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-muted">
                {S.focus.slice(0, 5).map((f) => (
                  <span key={f} className="flex items-center gap-1.5"><Icon name="check" size={13} className="text-success" />{f}</span>
                ))}
              </div>
            </div>

            {/* Terminal-ish identity card */}
            <div className="animate-fade-up card overflow-hidden lg:justify-self-end lg:w-full lg:max-w-md">
              <div className="flex items-center gap-2 border-b border-line bg-line/25 px-4 py-2.5" dir="ltr">
                <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                <span className="ms-2 font-mono text-[11px] text-subtle">~/kavosh/whoami</span>
              </div>
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-md text-xl font-black text-white"
                    style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                    {S.owner.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{S.owner.name}</p>
                    <p className="line-clamp-2 text-xs leading-5 text-muted">{S.owner.title}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-subtle">
                      <span className="flex items-center gap-1"><Icon name="globe" size={11} />{S.owner.location}</span>
                      <span className="flex items-center gap-1"><Icon name="user" size={11} />{S.owner.languages.join(' · ')}</span>
                    </p>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {S.skills.slice(0, 4).map((s) => (
                    <div key={s.name}>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-medium text-muted" dir="ltr">{s.name}</span>
                        <span className="tabular text-subtle">{s.level}٪</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                        <div className="h-full rounded-full" style={{ width: `${s.level}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 border-t border-line pt-4">
                  {S.stack.slice(0, 6).map((t) => (
                    <span key={t} className="rounded-full bg-line/60 px-2 py-0.5 font-mono text-[10px] text-muted" dir="ltr">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Stats strip */}
          <dl className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'مقاله', value: stats.articles, icon: 'book' },
              { label: 'پژوهش', value: stats.research, icon: 'flask' },
              { label: 'پروژه', value: stats.projects, icon: 'layers' },
              { label: 'ابزار', value: stats.programs, icon: 'cpu' },
              { label: 'بازدید', value: stats.views, icon: 'eye' },
              { label: 'عضو', value: stats.users, icon: 'users' },
            ].map((s) => (
              <div key={s.label} className="card p-4 text-center">
                <Icon name={s.icon} size={17} className="mx-auto mb-2 text-brand-600" />
                <dd className="text-xl font-extrabold tabular">{compact(s.value)}</dd>
                <dt className="mt-0.5 text-[11px] text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Personalized / trending ───────────────────────── */}
      {reco.length > 0 && (
        <section className="section-tight">
          <div className="container-page">
            <SectionHeader
              eyebrow={user ? 'پیشنهاد اختصاصی' : 'برای شروع'}
              title={user ? 'بر اساس علایق شما' : 'محبوب‌ترین مطالب کاوش'}
              description={user ? 'این فهرست از رفتار مطالعه، ذخیره‌ها و علایق ثبت‌شده‌ی شما ساخته شده است.' : 'وارد شوید تا پیشنهادها بر اساس علایق شما شخصی‌سازی شود.'}
              href={user ? '/dashboard/recommended' : '/register'}
              hrefLabel={user ? 'همه‌ی پیشنهادها' : 'ساخت حساب رایگان'}
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {reco.map((r) => <ContentCard key={r.id} item={r} />)}
            </div>
          </div>
        </section>
      )}

      {/* ── Featured projects ─────────────────────────────── */}
      <section className="section">
        <div className="container-page">
          <SectionHeader eyebrow="Projects" title="پروژه‌های منتخب" description="سیستم‌هایی که ساخته‌ام، همراه با معماری، چالش‌ها و کد." href="/projects" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.items.map((p) => <ContentCard key={p.id} item={p} />)}
          </div>
        </div>
      </section>

      {/* ── Research + latest split ───────────────────────── */}
      <section className="section-tight">
        <div className="container-page grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <SectionHeader eyebrow="Research" title="تحقیقات منتخب" href="/research" />
            <div className="grid gap-5 sm:grid-cols-2">
              {featuredResearch.items.slice(0, 2).map((r) => <ContentCard key={r.id} item={r} />)}
            </div>
            <div className="mt-5 grid gap-3">
              {popularArticles.items.map((a) => <ContentCard key={a.id} item={a} compactMode />)}
            </div>
          </div>

          <aside className="space-y-8">
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold">
                <Icon name="rocket" size={17} className="text-accent" />داغ‌ترین‌ها
              </h2>
              <ol className="space-y-3">
                {hot.map((h, i) => (
                  <li key={h.id} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-[11px] font-bold text-brand-600 tabular">
                      {(i + 1).toLocaleString('fa-IR')}
                    </span>
                    <Link href={`/${{ ARTICLE: 'articles', RESEARCH: 'research', PROJECT: 'projects', PROGRAM: 'programs', TUTORIAL: 'tutorials' }[h.type] ?? 'search'}/${h.slug}`}
                      className="min-w-0 flex-1 text-[13px] font-semibold leading-6 hover:text-brand-600">
                      <span className="line-clamp-2">{h.title}</span>
                      <span className="mt-1 flex items-center gap-2.5 text-[11px] font-normal text-subtle tabular">
                        <span className="flex items-center gap-1"><Icon name="eye" size={11} />{compact(h.views)}</span>
                        <span>·</span><span>{h.category}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            <div className="card overflow-hidden">
              <div className="p-5">
                <span className="grid h-10 w-10 place-items-center rounded-md text-white"
                  style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                  <Icon name="sparkles" size={19} />
                </span>
                <h2 className="mt-3.5 text-base font-extrabold">دستیار هوشمند کاوش</h2>
                <p className="mt-2 text-[13px] leading-7 text-muted">
                  پرسش‌تان را بپرسید؛ دستیار در مقالات، تحقیقات و مستندات پروژه‌ها جست‌وجو می‌کند و پاسخ را
                  <strong className="text-fg"> فقط بر پایه‌ی محتوای واقعی سایت </strong>
                  می‌سازد و منابع را نشان می‌دهد.
                </p>
                <Link href="/assistant" className="btn-primary btn-sm mt-4 w-full">شروع گفتگو<Icon name="arrow" size={14} className="flip-x" /></Link>
              </div>
            </div>

            <div>
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold"><Icon name="clock" size={17} className="text-brand-600" />آخرین مطالب</h2>
              <div className="space-y-3">
                {latest.items.slice(0, 4).map((l) => <ContentCard key={l.id} item={l} compactMode />)}
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* ── New projects ──────────────────────────────────── */}
      <section className="section">
        <div className="container-page">
          <SectionHeader eyebrow="Latest" title="تازه‌ترین پروژه‌ها و ابزارها" href="/programs" hrefLabel="مشاهده ابزارها" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {newProjects.items.map((p) => <ContentCard key={p.id} item={p} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="section">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-lg border border-line p-8 text-center sm:p-14">
            <div className="absolute inset-0 aurora" aria-hidden />
            <div className="relative">
              <h2 className="text-2xl font-extrabold sm:text-3xl">کتابخانه‌ی دانش خود را بسازید</h2>
              <p className="lead mx-auto mt-4 max-w-2xl">
                با یک حساب رایگان، مطالب را کامل بخوانید، ذخیره کنید، فایل‌ها را دانلود کنید و پیشنهادهایی دریافت کنید که واقعاً به کارتان می‌آید.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {user ? (
                  <Link href="/dashboard" className="btn-primary btn-lg"><Icon name="grid" size={18} />رفتن به پنل کاربری</Link>
                ) : (
                  <>
                    <Link href="/register" className="btn-primary btn-lg"><Icon name="user" size={18} />ساخت حساب رایگان</Link>
                    <Link href="/login" className="btn-secondary btn-lg">ورود به حساب</Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
