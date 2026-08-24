import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { aiSettingsSchema } from '@/lib/validation';
import { reindexKnowledgeBase } from '@/lib/rag';
import { audit } from '@/lib/audit';

export const GET = route(async () => {
  await requireAdminPermission('ai.manage');
  const [settings, chunks, usage, recent] = await Promise.all([
    prisma.aISetting.findUnique({ where: { id: 'singleton' } }),
    prisma.knowledgeChunk.count(),
    prisma.aIMessage.count({ where: { role: 'assistant' } }),
    prisma.aIMessage.findMany({ where: { role: 'user' }, orderBy: { createdAt: 'desc' }, take: 15, select: { content: true, createdAt: true } }),
  ]);
  return ok({ settings, chunks, usage, recent });
});

export const PUT = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('ai.manage');
  const data = aiSettingsSchema.parse(await req.json());
  const updated = await prisma.aISetting.upsert({ where: { id: 'singleton' }, create: { id: 'singleton', ...data }, update: data });
  await audit('admin.settings', { actorId: user.id, entity: 'ai', meta: { assistantName: data.assistantName } });
  return ok(updated);
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('ai.manage');
  const result = await reindexKnowledgeBase();
  await audit('ai.reindex', { actorId: user.id, meta: result });
  return ok(result);
});
