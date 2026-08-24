import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { recoSettingsSchema } from '@/lib/validation';
import { invalidateCorpus, recomputeScores } from '@/lib/recommend';
import { audit } from '@/lib/audit';
import { z } from 'zod';

export const GET = route(async () => {
  await requireAdminPermission('reco.manage');
  const [settings, feedback, boosted, excluded] = await Promise.all([
    prisma.recoSetting.findUnique({ where: { id: 'singleton' } }),
    prisma.recommendationFeedback.groupBy({ by: ['relevant'], _count: { relevant: true } }),
    prisma.content.findMany({ where: { boost: { not: 0 } }, select: { id: true, title: true, boost: true, type: true, slug: true } }),
    prisma.content.findMany({ where: { excluded: true }, select: { id: true, title: true, type: true, slug: true } }),
  ]);
  const relevant = feedback.find((f) => f.relevant)?._count.relevant ?? 0;
  const notRelevant = feedback.find((f) => !f.relevant)?._count.relevant ?? 0;
  return ok({ settings, feedback: { relevant, notRelevant, precision: relevant + notRelevant ? relevant / (relevant + notRelevant) : null }, boosted, excluded });
});

export const PUT = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('reco.manage');
  const data = recoSettingsSchema.parse(await req.json());
  const updated = await prisma.recoSetting.upsert({ where: { id: 'singleton' }, create: { id: 'singleton', ...data }, update: data });
  invalidateCorpus();
  await audit('admin.settings', { actorId: user.id, entity: 'reco' });
  return ok(updated);
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('reco.manage');
  const body = await req.json().catch(() => ({}));
  if (body.action === 'boost') {
    const { contentId, boost, excluded } = z.object({ contentId: z.string(), boost: z.number().min(-10).max(10).optional(), excluded: z.boolean().optional() }).parse(body);
    await prisma.content.update({ where: { id: contentId }, data: { ...(boost !== undefined ? { boost } : {}), ...(excluded !== undefined ? { excluded } : {}) } });
    invalidateCorpus();
    return ok({ updated: true });
  }
  const result = await recomputeScores();
  invalidateCorpus();
  await audit('reco.recalculate', { actorId: user.id, meta: result });
  return ok(result);
});
