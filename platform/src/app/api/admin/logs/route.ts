import { prisma } from '@/lib/db';
import { route, ok, paginate } from '@/lib/api';
import { requireAdminPermission } from '@/lib/auth';

export const GET = route(async (req) => {
  await requireAdminPermission('admin.access');
  const sp = new URL(req.url).searchParams;
  const { skip, take, page, size } = paginate(sp, 30);
  const where = sp.get('action') ? { action: { contains: sp.get('action')! } } : {};
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: { actor: { select: { name: true, email: true } } } }),
    prisma.auditLog.count({ where }),
  ]);
  return ok({ items, total, page, size, pages: Math.ceil(total / size) || 1 });
});
