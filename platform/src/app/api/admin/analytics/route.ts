import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { requireAdminPermission } from '@/lib/auth';
import { searchTrends } from '@/lib/search';

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export const GET = route(async (req) => {
  await requireAdminPermission('analytics.read');
  const days = Math.min(180, Number(new URL(req.url).searchParams.get('days') || 30));
  const since = new Date(Date.now() - days * 864e5);
  const prevSince = new Date(Date.now() - days * 2 * 864e5);

  const [
    totalUsers, newUsers, prevNewUsers, activeUsers, totalViews, viewsInRange, prevViews,
    downloads, prevDownloads, aiQueries, contentCount, events, popularContent, popularDownloads,
    topCategories, topTags, activeUsersList, trends, sessionsByDevice, avgRead,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count({ where: { createdAt: { gte: prevSince, lt: since } } }),
    prisma.user.count({ where: { lastLoginAt: { gte: new Date(Date.now() - 30 * 864e5) } } }),
    prisma.view.count(),
    prisma.view.count({ where: { createdAt: { gte: since } } }),
    prisma.view.count({ where: { createdAt: { gte: prevSince, lt: since } } }),
    prisma.downloadEvent.count({ where: { createdAt: { gte: since } } }),
    prisma.downloadEvent.count({ where: { createdAt: { gte: prevSince, lt: since } } }),
    prisma.aIMessage.count({ where: { role: 'user', createdAt: { gte: since } } }),
    prisma.content.groupBy({ by: ['type'], _count: { type: true }, where: { status: 'PUBLISHED' } }),
    prisma.analyticsEvent.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, name: true, device: true, visitorId: true, userId: true } }),
    prisma.content.findMany({ where: { status: 'PUBLISHED' }, orderBy: { views: 'desc' }, take: 8, select: { id: true, title: true, type: true, slug: true, views: true, likeCount: true, bookmarkCount: true, trendScore: true } }),
    prisma.fileAsset.findMany({ orderBy: { downloadCount: 'desc' }, take: 6, select: { title: true, slug: true, downloadCount: true, kind: true } }),
    prisma.content.groupBy({ by: ['categoryId'], _sum: { views: true }, _count: { categoryId: true }, orderBy: { _sum: { views: 'desc' } }, take: 6 }),
    prisma.tag.findMany({ orderBy: { useCount: 'desc' }, take: 10, select: { name: true, useCount: true } }),
    prisma.user.findMany({
      orderBy: { views: { _count: 'desc' } }, take: 6,
      select: { id: true, name: true, email: true, _count: { select: { views: true, bookmarks: true, reading: true } } },
    }),
    searchTrends(10),
    prisma.analyticsEvent.groupBy({ by: ['device'], _count: { device: true }, where: { createdAt: { gte: since } } }),
    prisma.readingHistory.aggregate({ _avg: { seconds: true, progress: true }, _count: { id: true } }),
  ]);

  // Daily series
  const seriesMap = new Map<string, { views: number; visitors: Set<string> }>();
  for (let i = days - 1; i >= 0; i--) {
    seriesMap.set(dayKey(new Date(Date.now() - i * 864e5)), { views: 0, visitors: new Set() });
  }
  const views = await prisma.view.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, userId: true, visitorId: true } });
  for (const v of views) {
    const k = dayKey(v.createdAt);
    const b = seriesMap.get(k);
    if (b) { b.views++; b.visitors.add(v.userId ?? v.visitorId ?? 'anon'); }
  }
  const series = [...seriesMap.entries()].map(([k, v]) => ({
    label: new Date(k).toLocaleDateString('fa-IR', { month: 'numeric', day: 'numeric' }),
    value: v.views, visitors: v.visitors.size,
  }));

  // Heatmap of activity (day-of-week × hour)
  const heat = new Map<string, number>();
  for (const e of events) {
    const d = e.createdAt.getDay(), h = e.createdAt.getHours();
    const k = `${d}-${h}`;
    heat.set(k, (heat.get(k) ?? 0) + 1);
  }
  const heatmap = [...heat.entries()].map(([k, value]) => {
    const [day, hour] = k.split('-').map(Number);
    return { day, hour, value };
  });

  const categories = await prisma.category.findMany({ where: { id: { in: topCategories.map((c) => c.categoryId!).filter(Boolean) } } });
  const categoryStats = topCategories
    .filter((c) => c.categoryId)
    .map((c) => ({ label: categories.find((x) => x.id === c.categoryId)?.name ?? '—', value: c._sum.views ?? 0 }));

  // Bounce rate proxy: sessions (visitor-days) with exactly one event
  const perVisitor = new Map<string, number>();
  events.forEach((e) => {
    const id = `${e.userId ?? e.visitorId ?? 'anon'}:${dayKey(e.createdAt)}`;
    perVisitor.set(id, (perVisitor.get(id) ?? 0) + 1);
  });
  const single = [...perVisitor.values()].filter((n) => n === 1).length;
  const bounceRate = perVisitor.size ? Math.round((single / perVisitor.size) * 100) : 0;

  const pct = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : cur ? 100 : 0);

  return ok({
    range: { days, since },
    kpis: {
      totalUsers, newUsers, newUsersDelta: pct(newUsers, prevNewUsers),
      activeUsers, totalViews, viewsInRange, viewsDelta: pct(viewsInRange, prevViews),
      downloads, downloadsDelta: pct(downloads, prevDownloads), aiQueries,
      uniqueVisitors: new Set(events.map((e) => e.userId ?? e.visitorId)).size,
      bounceRate,
      avgReadSeconds: Math.round(avgRead._avg.seconds ?? 0),
      avgProgress: Math.round((avgRead._avg.progress ?? 0) * 100),
    },
    series, heatmap,
    contentCount: contentCount.map((c) => ({ label: c.type, value: c._count.type })),
    popularContent, popularDownloads, categoryStats,
    topTags: topTags.map((t) => ({ label: t.name, value: t.useCount })),
    activeUsersList, searchTrends: trends,
    devices: sessionsByDevice.map((d) => ({ label: d.device ?? 'unknown', value: d._count.device })),
  });
});
