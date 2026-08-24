import { prisma } from '@/lib/db';
import { env } from '@/lib/env';
import { contentHref } from '@/lib/format';

export const dynamic = 'force-dynamic';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET() {
  const items = await prisma.content.findMany({
    where: { status: 'PUBLISHED' }, orderBy: { publishedAt: 'desc' }, take: 40,
    include: { category: true, author: { select: { name: true } } },
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>کاوش — پلتفرم پژوهش و نوآوری</title>
    <link>${env.SITE_URL}</link>
    <description>مقالات، تحقیقات، پروژه‌ها و ابزارهای هوش مصنوعی</description>
    <language>fa-IR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${env.SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items.map((i) => `    <item>
      <title>${esc(i.title)}</title>
      <link>${env.SITE_URL}${contentHref(i.type, i.slug)}</link>
      <guid isPermaLink="true">${env.SITE_URL}${contentHref(i.type, i.slug)}</guid>
      <description>${esc(i.excerpt)}</description>
      <category>${esc(i.category?.name ?? i.type)}</category>
      <author>${esc(i.author?.name ?? 'KAVOSH')}</author>
      <pubDate>${(i.publishedAt ?? i.createdAt).toUTCString()}</pubDate>
    </item>`).join('\n')}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' },
  });
}
