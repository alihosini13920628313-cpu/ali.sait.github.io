import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { assertCsrf, requireAdminPermission, requireUser } from '@/lib/auth';
import { contentSchema } from '@/lib/validation';
import { audit } from '@/lib/audit';
import { readingTimeMinutes } from '@/lib/text';
import { invalidateIndex } from '@/lib/search';
import { invalidateCorpus } from '@/lib/recommend';
import { notifySubscribers, stripTags, tagConnect } from '@/lib/cms';

export const GET = route(async (_req, { params }) => {
  await requireAdminPermission('content.read');
  const { id } = await params;
  const item = await prisma.content.findUnique({
    where: { id },
    include: { tags: { include: { tag: true } }, category: true, revisions: { orderBy: { createdAt: 'desc' }, take: 20, include: { editor: { select: { name: true } } } }, files: true },
  });
  if (!item) return fail('یافت نشد', 404);
  return ok(item);
});

export const PUT = route(async (req, { params }) => {
  await assertCsrf(req);
  const user = await requireUser();
  const { id } = await params;
  const existing = await prisma.content.findUnique({ where: { id } });
  if (!existing) return fail('یافت نشد', 404);

  // Authors may only edit their own content — enforced server-side, never in the UI alone.
  const canEditAll = user.permissions.includes('content.update') || user.roles.includes('ADMIN');
  const canEditOwn = user.permissions.includes('content.update.own') && existing.authorId === user.id;
  if (!canEditAll && !canEditOwn) return fail('Forbidden', 403);

  const input = contentSchema.parse(await req.json());
  const wasPublished = existing.status === 'PUBLISHED';
  const publishing = input.status === 'PUBLISHED';
  if (publishing && !wasPublished && !canEditAll && !user.permissions.includes('content.publish')) {
    return fail('اجازه‌ی انتشار ندارید', 403);
  }

  // Resolve/create tags BEFORE opening the transaction so the interactive tx stays short.
  const tagLinks = await tagConnect(input.tags);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.contentTag.deleteMany({ where: { contentId: id } });
    const c = await tx.content.update({
      where: { id },
      data: {
        ...stripTags(input),
        readingTime: readingTimeMinutes(input.body + JSON.stringify(input.payload)),
        publishedAt: publishing ? existing.publishedAt ?? new Date() : existing.publishedAt,
        publishAt: input.publishAt ? new Date(input.publishAt) : null,
        payload: JSON.stringify(input.payload ?? {}),
        tags: { create: tagLinks },
      },
    });
    if (existing.body !== input.body || existing.version !== input.version) {
      await tx.contentRevision.create({
        data: { contentId: id, version: input.version, title: input.title, body: input.body, payload: JSON.stringify(input.payload ?? {}), note: input.revisionNote ?? 'ویرایش', editorId: user.id },
      });
    }
    return c;
  }, { timeout: 15000 });

  await audit('content.update', { actorId: user.id, entity: 'content', entityId: id, meta: { status: input.status } });
  invalidateIndex(); invalidateCorpus();
  if (publishing && !wasPublished) await notifySubscribers(id, input.type, input.title, input.slug);
  return ok(updated);
});

export const DELETE = route(async (req, { params }) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('content.delete');
  const { id } = await params;
  await prisma.content.delete({ where: { id } });
  await audit('content.delete', { actorId: user.id, entity: 'content', entityId: id });
  invalidateIndex(); invalidateCorpus();
  return ok({ deleted: true });
});
