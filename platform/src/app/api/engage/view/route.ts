import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { z } from 'zod';

const schema = z.object({ contentId: z.string(), visitorId: z.string().max(64).optional(), device: z.string().max(20).optional() });

export const POST = route(async (req) => {
  await enforceRateLimit('view', 120, 60);
  const { contentId, visitorId, device } = schema.parse(await req.json());
  const user = await getCurrentUser();

  // Deduplicate: one counted view per user/visitor per content per 6h
  const since = new Date(Date.now() - 6 * 36e5);
  const recent = await prisma.view.findFirst({
    where: { contentId, createdAt: { gte: since }, ...(user ? { userId: user.id } : { visitorId: visitorId ?? '-' }) },
  });
  if (recent) return ok({ counted: false });

  await prisma.$transaction([
    prisma.view.create({ data: { contentId, userId: user?.id ?? null, visitorId: user ? null : visitorId, device } }),
    prisma.content.update({ where: { id: contentId }, data: { views: { increment: 1 }, uniqueViews: { increment: 1 } } }),
  ]);
  return ok({ counted: true });
});
