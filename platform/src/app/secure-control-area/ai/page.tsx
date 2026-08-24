import { AISettingsPanel } from '@/components/admin/AdminActions';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { getAISettings } from '@/lib/rag';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('ai.manage');
  const [settings, chunks, usage, recent] = await Promise.all([
    getAISettings(),
    prisma.knowledgeChunk.count(),
    prisma.aIMessage.count({ where: { role: 'assistant' } }),
    prisma.aIMessage.findMany({ where: { role: 'user' }, orderBy: { createdAt: 'desc' }, take: 15, select: { content: true, createdAt: true } }),
  ]);
  return <AISettingsPanel initial={JSON.parse(JSON.stringify(settings))} stats={{ chunks, usage, recent: JSON.parse(JSON.stringify(recent)) }} />;
}
