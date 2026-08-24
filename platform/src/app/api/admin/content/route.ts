import { prisma } from '@/lib/db';
import { route, ok, fail, paginate } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { contentSchema } from '@/lib/validation';
import { audit } from '@/lib/audit';
import { readingTimeMinutes } from '@/lib/text';
import { invalidateIndex } from '@/lib/search';
import { invalidateCorpus } from '@/lib/recommend';
import { notifySubscribers, stripTags, tagConnect } from '@/lib/cms';

export const GET = route(async (req) => {
  await requireAdminPermission('content.read');
  const sp = new URL(req.url).searchParams;
  const { skip, take, page, size } = paginate(sp, 20);
  const where: any = {};
  if (sp.get('type')) where.type = sp.get('type');
  if (sp.get('status')) where.status = sp.get('status');
  if (sp.get('q')) where.OR = [{ title: { contains: sp.get('q')! } }, { slug: { contains: sp.get('q')! } }];

  const [items, total] = await Promise.all([
    prisma.content.findMany({
      where, skip, take, orderBy: { updatedAt: 'desc' },
      include: { category: true, author: { select: { name: true } }, tags: { include: { tag: true } }, _count: { select: { revisions: true } } },
    }),
    prisma.content.count({ where }),
  ]);
  return ok({ items, total, page, size, pages: Math.ceil(total / size) || 1 });
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('content.create');
  const input = contentSchema.parse(await req.json());

  const dup = await prisma.content.findUnique({ where: { type_slug_locale: { type: input.type, slug: input.slug, locale: input.locale } } });
  if (dup) return fail('محتوایی با این اسلاگ و نوع از قبل وجود دارد', 409);

  const publishing = input.status === 'PUBLISHED';
  const tagLinks = await tagConnect(input.tags);
  const content = await prisma.content.create({
    data: {
      ...stripTags(input),
      authorId: user.id,
      readingTime: readingTimeMinutes(input.body + JSON.stringify(input.payload)),
      publishedAt: publishing ? new Date() : null,
      publishAt: input.publishAt ? new Date(input.publishAt) : null,
      payload: JSON.stringify(input.payload ?? {}),
      tags: { create: tagLinks },
    },
  });
  await prisma.contentRevision.create({
    data: { contentId: content.id, version: input.version, title: input.title, body: input.body, payload: JSON.stringify(input.payload ?? {}), note: input.revisionNote ?? 'ایجاد اولیه', editorId: user.id },
  });
  await audit('content.create', { actorId: user.id, entity: 'content', entityId: content.id, meta: { type: input.type, slug: input.slug } });
  invalidateIndex(); invalidateCorpus();
  if (publishing) await notifySubscribers(content.id, input.type, input.title, input.slug);
  return ok(content);
});
