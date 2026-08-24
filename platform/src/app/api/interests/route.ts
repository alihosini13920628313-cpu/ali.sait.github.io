import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireUser } from '@/lib/auth';
import { rebuildUserInterests } from '@/lib/recommend';
import { z } from 'zod';

export const GET = route(async () => {
  const user = await requireUser();
  const [interests, tags, categories] = await Promise.all([
    prisma.userInterest.findMany({ where: { userId: user.id }, orderBy: { weight: 'desc' } }),
    prisma.tag.findMany({ orderBy: { useCount: 'desc' }, take: 30 }),
    prisma.category.findMany(),
  ]);
  return ok({ interests, tags, categories });
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  const { topics } = z.object({ topics: z.array(z.string()).max(30) }).parse(await req.json());
  await prisma.userInterest.deleteMany({ where: { userId: user.id, source: 'EXPLICIT' } });
  for (const topic of topics) {
    await prisma.userInterest.upsert({
      where: { userId_topic: { userId: user.id, topic } },
      create: { userId: user.id, topic, weight: 1, source: 'EXPLICIT' },
      update: { weight: 1, source: 'EXPLICIT' },
    });
  }
  const profile = await rebuildUserInterests(user.id);
  return ok({ profile });
});
