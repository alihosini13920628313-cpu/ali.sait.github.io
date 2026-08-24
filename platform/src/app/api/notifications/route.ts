import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireUser } from '@/lib/auth';

export const GET = route(async () => {
  const user = await requireUser();
  const items = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 });
  return ok({ items, unread: items.filter((i) => !i.readAt).length });
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  return ok({ read: true });
});
