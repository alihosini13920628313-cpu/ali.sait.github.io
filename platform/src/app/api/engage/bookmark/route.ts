import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireUser } from '@/lib/auth';
import { rebuildUserInterests } from '@/lib/recommend';
import { z } from 'zod';

const schema = z.object({ contentId: z.string() });

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  const { contentId } = schema.parse(await req.json());

  const existing = await prisma.bookmark.findUnique({ where: { userId_contentId: { userId: user.id, contentId } } });
  if (existing) {
    await prisma.$transaction([
      prisma.bookmark.delete({ where: { id: existing.id } }),
      prisma.content.update({ where: { id: contentId }, data: { bookmarkCount: { decrement: 1 } } }),
    ]);
    return ok({ bookmarked: false });
  }
  await prisma.$transaction([
    prisma.bookmark.create({ data: { userId: user.id, contentId } }),
    prisma.content.update({ where: { id: contentId }, data: { bookmarkCount: { increment: 1 } } }),
  ]);
  rebuildUserInterests(user.id).catch(() => {});
  return ok({ bookmarked: true });
});
