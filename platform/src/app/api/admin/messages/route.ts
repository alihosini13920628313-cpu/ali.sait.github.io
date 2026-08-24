import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { z } from 'zod';

export const GET = route(async () => {
  await requireAdminPermission('admin.access');
  return ok(await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }));
});

export const PATCH = route(async (req) => {
  await assertCsrf(req);
  await requireAdminPermission('admin.access');
  const { id, status } = z.object({ id: z.string(), status: z.enum(['NEW', 'READ', 'REPLIED', 'SPAM']) }).parse(await req.json());
  return ok(await prisma.contactMessage.update({ where: { id }, data: { status } }));
});
