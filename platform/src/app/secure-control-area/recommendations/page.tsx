import { RecoSettingsPanel } from '@/components/admin/AdminActions';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { getRecoSettings } from '@/lib/recommend';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('reco.manage');
  const [settings, fb, boosted, excluded] = await Promise.all([
    getRecoSettings(),
    prisma.recommendationFeedback.groupBy({ by: ['relevant'], _count: { relevant: true } }),
    prisma.content.findMany({ where: { boost: { not: 0 } }, select: { id: true, title: true, boost: true } }),
    prisma.content.findMany({ where: { excluded: true }, select: { id: true, title: true } }),
  ]);
  const relevant = fb.find((f) => f.relevant)?._count.relevant ?? 0;
  const notRelevant = fb.find((f) => !f.relevant)?._count.relevant ?? 0;
  return (
    <RecoSettingsPanel
      initial={JSON.parse(JSON.stringify(settings))}
      feedback={{ relevant, notRelevant, precision: relevant + notRelevant ? relevant / (relevant + notRelevant) : null }}
      boosted={boosted} excluded={excluded} />
  );
}
