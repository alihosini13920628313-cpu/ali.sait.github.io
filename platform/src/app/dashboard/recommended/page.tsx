import { ContentCard } from '@/components/content/ContentCard';
import { RecoFeedback } from '@/components/content/Reader';
import { EmptyState } from '@/components/ui/Static';
import { requirePageUser } from '@/lib/guard';
import { recommendForUser, trending } from '@/lib/recommend';
import { Icon } from '@/components/ui/Icon';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requirePageUser();
  const [personal, hot, articles, research] = await Promise.all([
    recommendForUser({ userId: user.id, limit: 8 }),
    trending(4),
    recommendForUser({ userId: user.id, limit: 4, types: ['ARTICLE', 'TUTORIAL'] }),
    recommendForUser({ userId: user.id, limit: 4, types: ['RESEARCH', 'PROJECT'] }),
  ]);

  const Section = ({ title, hint, items, showFeedback }: { title: string; hint: string; items: any[]; showFeedback?: boolean }) => (
    <section>
      <h2 className="text-[15px] font-extrabold">{title}</h2>
      <p className="mb-4 mt-1 text-[12.5px] text-muted">{hint}</p>
      {items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((r) => (
            <div key={r.id} className="space-y-2">
              <ContentCard item={r} />
              {showFeedback && <RecoFeedback contentId={r.id} strategy={r.strategy} />}
            </div>
          ))}
        </div>
      ) : <EmptyState icon="sparkles" title="فعلاً موردی نیست" />}
    </section>
  );

  return (
    <div className="space-y-10">
      <header>
        <h1 className="flex items-center gap-2 text-xl font-extrabold"><Icon name="sparkles" size={20} className="text-accent" />پیشنهاد برای شما</h1>
        <p className="mt-1.5 text-[13.5px] leading-7 text-muted">
          موتور ترکیبی کاوش: محبوبیت، شباهت محتوایی (TF-IDF)، فیلترینگ مشارکتی و تازگی — با قید تنوع تا فهرست یکنواخت نشود.
        </p>
      </header>
      <Section title="بر اساس علایق شما" hint="ترکیب رفتار مطالعه، ذخیره‌ها و موضوعات انتخابی شما." items={personal} showFeedback />
      <Section title="مقالات و آموزش‌های مناسب شما" hint="فیلترشده روی محتوای خواندنی." items={articles} />
      <Section title="پژوهش‌ها و پروژه‌های مرتبط" hint="بر پایه‌ی شباهت موضوعی با آنچه دنبال می‌کنید." items={research} />
      <Section title="داغ‌ترین‌های کاوش" hint="امتیاز روند = تعامل وزنی × میرایی زمانی + رشد اخیر." items={hot} />
    </div>
  );
}
