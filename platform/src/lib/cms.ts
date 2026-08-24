import 'server-only';
import { prisma } from './db';

/** Strips non-column fields before handing the payload to Prisma. */
export function stripTags(input: any) {
  const { tags, payload, publishAt, revisionNote, ...rest } = input;
  return rest;
}

/** Upserts tags by slug and returns join-table rows. Run OUTSIDE interactive transactions. */
export async function tagConnect(slugs: string[]) {
  const out: { tagId: string }[] = [];
  for (const slug of slugs) {
    const tag = await prisma.tag.upsert({ where: { slug }, create: { slug, name: slug }, update: {} });
    out.push({ tagId: tag.id });
  }
  return out;
}

const TYPE_TO_NOTIFICATION: Record<string, string> = { ARTICLE: 'NEW_ARTICLE', RESEARCH: 'NEW_RESEARCH', PROJECT: 'NEW_PROJECT' };
const TYPE_TO_PATH: Record<string, string> = { ARTICLE: 'articles', RESEARCH: 'research', PROJECT: 'projects', PROGRAM: 'programs', TUTORIAL: 'tutorials' };

/** Fan-out notification on first publish. Batched and failure-tolerant. */
export async function notifySubscribers(contentId: string, type: string, title: string, slug: string) {
  const users = await prisma.user.findMany({ where: { isActive: true }, select: { id: true }, take: 500 });
  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      type: TYPE_TO_NOTIFICATION[type] ?? 'SYSTEM',
      title: `محتوای جدید: ${title}`,
      body: 'همین حالا در کاوش منتشر شد',
      href: `/${TYPE_TO_PATH[type] ?? 'search'}/${slug}`,
    })),
  }).catch(() => {});
}
