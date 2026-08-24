import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireUser } from '@/lib/auth';
import { rebuildUserInterests } from '@/lib/recommend';

export const DELETE = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  await prisma.$transaction([
    prisma.readingHistory.deleteMany({ where: { userId: user.id } }),
    prisma.view.deleteMany({ where: { userId: user.id } }),
    prisma.searchQuery.deleteMany({ where: { userId: user.id } }),
    prisma.userInterest.deleteMany({ where: { userId: user.id, source: 'BEHAVIOR' } }),
  ]);
  await rebuildUserInterests(user.id).catch(() => {});
  return ok({ cleared: true });
});
