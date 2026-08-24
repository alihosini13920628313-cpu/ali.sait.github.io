import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, getCurrentUser } from '@/lib/auth';
import { z } from 'zod';

const schema = z.object({
  contentId: z.string(),
  progress: z.number().min(0).max(1),
  seconds: z.number().int().min(0).max(7200),
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await getCurrentUser();
  const { contentId, progress, seconds } = schema.parse(await req.json());
  if (!user) return ok({ saved: false }); // anonymous reading is not tracked per-person

  const existing = await prisma.readingHistory.findUnique({ where: { userId_contentId: { userId: user.id, contentId } } });
  const delta = Math.max(0, seconds - (existing?.seconds ?? 0));

  await prisma.$transaction([
    prisma.readingHistory.upsert({
      where: { userId_contentId: { userId: user.id, contentId } },
      create: { userId: user.id, contentId, progress, seconds, completed: progress > 0.9, lastReadAt: new Date() },
      update: {
        progress: Math.max(existing?.progress ?? 0, progress),
        seconds: Math.max(existing?.seconds ?? 0, seconds),
        completed: progress > 0.9 || !!existing?.completed,
        lastReadAt: new Date(),
      },
    }),
    prisma.content.update({ where: { id: contentId }, data: { totalReadSeconds: { increment: delta } } }),
  ]);
  return ok({ saved: true });
});
