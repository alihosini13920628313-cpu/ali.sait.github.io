import { InterestPicker } from '@/components/dashboard/InterestPicker';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requirePageUser();
  const [interests, tags, categories] = await Promise.all([
    prisma.userInterest.findMany({ where: { userId: user.id }, orderBy: { weight: 'desc' } }),
    prisma.tag.findMany({ orderBy: { useCount: 'desc' }, take: 24 }),
    prisma.category.findMany(),
  ]);

  const options = [
    ...categories.map((c) => ({ slug: c.slug, name: c.name, kind: 'category' })),
    ...tags.map((t) => ({ slug: t.slug, name: t.name, kind: 'tag' })),
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold">علاقه‌مندی‌ها</h1>
        <p className="mt-1.5 text-[13.5px] text-muted">پیشنهادها را دقیق‌تر کنید.</p>
      </header>
      <InterestPicker
        options={options}
        initial={interests.filter((i) => i.source === 'EXPLICIT').map((i) => i.topic)}
        profile={interests.map((i) => ({ topic: i.topic, weight: i.weight, source: i.source }))}
      />
    </div>
  );
}
