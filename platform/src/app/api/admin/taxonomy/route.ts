import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { z } from 'zod';

export const GET = route(async () => {
  await requireAdminPermission('content.read');
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ include: { _count: { select: { contents: true } } }, orderBy: { name: 'asc' } }),
    prisma.tag.findMany({ include: { _count: { select: { contents: true } } }, orderBy: { useCount: 'desc' } }),
  ]);
  return ok({ categories, tags });
});

const catSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/).max(60), name: z.string().min(2).max(60), nameEn: z.string().max(60), icon: z.string().max(30).optional(), color: z.string().max(20).optional(), description: z.string().max(300).optional() });
const tagSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/).max(60), name: z.string().min(1).max(60) });

export const POST = route(async (req) => {
  await assertCsrf(req);
  await requireAdminPermission('taxonomy.manage');
  const body = await req.json();
  if (body.kind === 'category') {
    const d = catSchema.parse(body.data);
    return ok(await prisma.category.upsert({ where: { slug: d.slug }, create: d, update: d }));
  }
  const d = tagSchema.parse(body.data);
  return ok(await prisma.tag.upsert({ where: { slug: d.slug }, create: d, update: d }));
});

export const DELETE = route(async (req) => {
  await assertCsrf(req);
  await requireAdminPermission('taxonomy.manage');
  const sp = new URL(req.url).searchParams;
  const kind = sp.get('kind'); const slug = sp.get('slug')!;
  if (kind === 'category') await prisma.category.delete({ where: { slug } });
  else await prisma.tag.delete({ where: { slug } });
  return ok({ deleted: true });
});
