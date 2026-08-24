import { prisma } from '@/lib/db';
import { route, ok, paginate } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { z } from 'zod';

export const GET = route(async (req) => {
  await requireAdminPermission('users.read');
  const sp = new URL(req.url).searchParams;
  const { skip, take, page, size } = paginate(sp, 20);
  const where = sp.get('q') ? { OR: [{ email: { contains: sp.get('q')! } }, { name: { contains: sp.get('q')! } }] } : {};
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where, skip, take, orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, email: true, username: true, isActive: true, createdAt: true, lastLoginAt: true,
        emailVerified: true, roles: { include: { role: true } },
        _count: { select: { bookmarks: true, views: true, reading: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);
  return ok({ items, total, page, size, pages: Math.ceil(total / size) || 1 });
});

export const PATCH = route(async (req) => {
  await assertCsrf(req);
  const actor = await requireAdminPermission('users.write');
  const { userId, isActive, role } = z.object({
    userId: z.string(), isActive: z.boolean().optional(), role: z.enum(['ADMIN', 'EDITOR', 'AUTHOR', 'USER']).optional(),
  }).parse(await req.json());

  if (isActive !== undefined) await prisma.user.update({ where: { id: userId }, data: { isActive } });
  if (role) {
    const r = await prisma.role.findUnique({ where: { name: role } });
    if (r) {
      await prisma.userRole.deleteMany({ where: { userId } });
      await prisma.userRole.create({ data: { userId, roleId: r.id } });
    }
  }
  await audit('admin.users.update', { actorId: actor.id, entity: 'user', entityId: userId, meta: { isActive, role } });
  return ok({ updated: true });
});
