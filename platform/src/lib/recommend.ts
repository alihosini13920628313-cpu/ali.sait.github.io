/**
 * KAVOSH Recommendation Engine
 * Hybrid: popularity (cold start) + content-based TF-IDF + item-item collaborative
 * filtering (co-occurrence) + freshness decay, all weights admin-tunable.
 */
import { prisma } from './db';
import { buildIdf, cosine, tfidfVector, tokenize, type SparseVector } from './text';

export type RecoItem = {
  id: string; type: string; slug: string; title: string; excerpt: string;
  coverUrl: string | null; category: string | null; tags: string[];
  readingTime: number; views: number; score: number; strategy: string; reason: string;
};

export async function getRecoSettings() {
  return (
    (await prisma.recoSetting.findUnique({ where: { id: 'singleton' } })) ??
    (await prisma.recoSetting.create({ data: { id: 'singleton' } }))
  );
}

const hrefFor = (type: string, slug: string) =>
  ({ ARTICLE: `/articles/${slug}`, RESEARCH: `/research/${slug}`, PROJECT: `/projects/${slug}`, PROGRAM: `/programs/${slug}`, TUTORIAL: `/tutorials/${slug}` })[type] ||
  `/${slug}`;
export { hrefFor };

/* ───────────────────────────── Trend & content scoring ───────────────────────────── */

/** Trend Score = weighted engagement with exponential time decay (half-life configurable). */
export async function recomputeScores() {
  const s = await getRecoSettings();
  const now = Date.now();
  const contents = await prisma.content.findMany({
    where: { status: 'PUBLISHED' },
    select: {
      id: true, views: true, likeCount: true, bookmarkCount: true, downloadCount: true,
      totalReadSeconds: true, publishedAt: true, boost: true, createdAt: true,
    },
  });

  // recent growth: views in the last 7 days
  const since = new Date(now - 7 * 864e5);
  const recent = await prisma.view.groupBy({ by: ['contentId'], where: { createdAt: { gte: since } }, _count: { contentId: true } });
  const recentMap = new Map(recent.map((r) => [r.contentId, r._count.contentId]));

  const updates = contents.map((c) => {
    const ageHours = (now - (c.publishedAt ?? c.createdAt).getTime()) / 36e5;
    const decay = Math.pow(0.5, ageHours / (s.halfLifeHours || 72));
    const engagement =
      c.views * s.trendViewW +
      c.likeCount * s.trendLikeW +
      c.bookmarkCount * s.trendBookmarkW +
      c.downloadCount * s.trendDownloadW +
      c.totalReadSeconds * s.trendReadW;
    const growth = (recentMap.get(c.id) || 0) * 2;
    const trendScore = (engagement + growth) * decay + c.boost * 10;

    // Content Score = popularity × engagement quality × freshness × relevance-ready base
    const popularity = Math.log1p(c.views);
    const engagementQuality = c.views ? (c.likeCount + c.bookmarkCount * 1.5 + c.downloadCount) / Math.max(1, c.views) : 0;
    const freshness = 1 / (1 + ageHours / (24 * 30));
    const contentScore = popularity * 0.4 + engagementQuality * 30 * 0.3 + freshness * 100 * 0.2 + c.boost * 0.1;

    return prisma.content.update({
      where: { id: c.id },
      data: { trendScore: Math.round(trendScore * 100) / 100, contentScore: Math.round(contentScore * 100) / 100 },
    });
  });
  await prisma.$transaction(updates);
  return { updated: updates.length };
}

/* ───────────────────────────── User interest profile ───────────────────────────── */

/** Derives an interest vector from real behaviour: views, reading depth, bookmarks, likes, downloads, searches. */
export async function rebuildUserInterests(userId: string) {
  const [reading, bookmarks, likes, searches] = await Promise.all([
    prisma.readingHistory.findMany({
      where: { userId },
      include: { content: { include: { tags: { include: { tag: true } }, category: true } } },
      orderBy: { lastReadAt: 'desc' },
      take: 200,
    }),
    prisma.bookmark.findMany({ where: { userId }, include: { content: { include: { tags: { include: { tag: true } }, category: true } } } }),
    prisma.like.findMany({ where: { userId }, include: { content: { include: { tags: { include: { tag: true } }, category: true } } } }),
    prisma.searchQuery.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);

  const weights = new Map<string, number>();
  const bump = (topic: string, w: number) => weights.set(topic, (weights.get(topic) || 0) + w);
  const now = Date.now();
  const recency = (d: Date) => Math.pow(0.5, (now - d.getTime()) / (30 * 864e5)); // 30-day half life

  for (const r of reading) {
    const w = (0.4 + r.progress * 1.2) * recency(r.lastReadAt);
    r.content.tags.forEach((t) => bump(t.tag.slug, w));
    if (r.content.category) bump(r.content.category.slug, w * 0.7);
  }
  for (const b of bookmarks) {
    b.content.tags.forEach((t) => bump(t.tag.slug, 2 * recency(b.createdAt)));
    if (b.content.category) bump(b.content.category.slug, 1.4 * recency(b.createdAt));
  }
  for (const l of likes) {
    l.content.tags.forEach((t) => bump(t.tag.slug, 1.5 * recency(l.createdAt)));
  }
  const tags = await prisma.tag.findMany();
  for (const s of searches) {
    const toks = tokenize(s.query);
    tags.forEach((t) => { if (toks.includes(tokenize(t.name)[0] ?? '')) bump(t.slug, 0.8 * recency(s.createdAt)); });
  }

  // keep explicit interests chosen by the user
  const explicit = await prisma.userInterest.findMany({ where: { userId, source: 'EXPLICIT' } });
  explicit.forEach((e) => bump(e.topic, 2.5));

  const max = Math.max(1, ...weights.values());
  const normalized = [...weights.entries()]
    .map(([topic, w]) => ({ topic, weight: Math.round((w / max) * 100) / 100 }))
    .filter((x) => x.weight > 0.02)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 30);

  await prisma.$transaction([
    prisma.userInterest.deleteMany({ where: { userId, source: 'BEHAVIOR' } }),
    ...normalized.map((n) =>
      prisma.userInterest.upsert({
        where: { userId_topic: { userId, topic: n.topic } },
        create: { userId, topic: n.topic, weight: n.weight, source: 'BEHAVIOR' },
        update: { weight: Math.max(n.weight, 0) },
      }),
    ),
  ]);
  return normalized;
}

/* ───────────────────────────── Candidate scoring ───────────────────────────── */

type Doc = {
  id: string; type: string; slug: string; title: string; excerpt: string; coverUrl: string | null;
  category: string | null; categorySlug: string | null; tags: string[]; tagSlugs: string[];
  readingTime: number; views: number; trendScore: number; contentScore: number;
  publishedAt: Date | null; tokens: string[]; vec: SparseVector; norm: number;
};

let CORPUS: { docs: Doc[]; idf: SparseVector; builtAt: number } | null = null;

export async function buildCorpus(force = false) {
  if (CORPUS && !force && Date.now() - CORPUS.builtAt < 60_000) return CORPUS;
  const rows = await prisma.content.findMany({
    where: { status: 'PUBLISHED', excluded: false },
    include: { category: true, tags: { include: { tag: true } } },
  });
  const tokenLists = rows.map((r) =>
    tokenize([r.title, r.excerpt, r.keywords, r.category?.name, r.tags.map((t) => t.tag.name).join(' '), r.body.slice(0, 4000)].filter(Boolean).join(' ')),
  );
  const idf = buildIdf(tokenLists);
  const docs: Doc[] = rows.map((r, i) => {
    const { vec, norm } = tfidfVector(tokenLists[i], idf);
    return {
      id: r.id, type: r.type, slug: r.slug, title: r.title, excerpt: r.excerpt, coverUrl: r.coverUrl,
      category: r.category?.name ?? null, categorySlug: r.category?.slug ?? null,
      tags: r.tags.map((t) => t.tag.name), tagSlugs: r.tags.map((t) => t.tag.slug),
      readingTime: r.readingTime, views: r.views, trendScore: r.trendScore, contentScore: r.contentScore,
      publishedAt: r.publishedAt, tokens: tokenLists[i], vec, norm,
    };
  });
  CORPUS = { docs, idf, builtAt: Date.now() };
  return CORPUS;
}
export const invalidateCorpus = () => { CORPUS = null; };

/** Item-item collaborative filtering via bookmark/like co-occurrence (cosine on user sets). */
async function collaborativeScores(seedIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!seedIds.length) return out;
  const interactions = await prisma.bookmark.findMany({ select: { userId: true, contentId: true } });
  const likes = await prisma.like.findMany({ select: { userId: true, contentId: true } });
  const all = [...interactions, ...likes];
  if (all.length < 5) return out;

  const byItem = new Map<string, Set<string>>();
  for (const i of all) {
    if (!byItem.has(i.contentId)) byItem.set(i.contentId, new Set());
    byItem.get(i.contentId)!.add(i.userId);
  }
  const seedUsers = new Set<string>();
  seedIds.forEach((id) => byItem.get(id)?.forEach((u) => seedUsers.add(u)));

  for (const [itemId, users] of byItem) {
    if (seedIds.includes(itemId)) continue;
    let inter = 0;
    users.forEach((u) => { if (seedUsers.has(u)) inter++; });
    if (!inter) continue;
    out.set(itemId, inter / Math.sqrt(users.size * Math.max(1, seedUsers.size)));
  }
  return out;
}

export type RecoContext = {
  userId?: string | null;
  limit?: number;
  types?: string[];
  excludeIds?: string[];
};

/** Main entry point: personalized hybrid recommendations with graceful cold-start fallback. */
export async function recommendForUser(ctx: RecoContext): Promise<RecoItem[]> {
  const { userId, limit = 8, types, excludeIds = [] } = ctx;
  const settings = await getRecoSettings();
  const corpus = await buildCorpus();
  const pool = corpus.docs.filter((d) => (!types?.length || types.includes(d.type)) && !excludeIds.includes(d.id));
  if (!pool.length) return [];

  const maxTrend = Math.max(1, ...pool.map((d) => d.trendScore));
  const maxContentScore = Math.max(1, ...pool.map((d) => d.contentScore));

  // Cold start → popularity + freshness only
  if (!userId) {
    return pool
      .map((d) => ({
        d,
        score: settings.wPopularity * (d.trendScore / maxTrend) + settings.wFreshness * freshness(d) + 0.2 * (d.contentScore / maxContentScore),
        strategy: 'POPULARITY',
        reason: 'محبوب‌ترین‌ها در کاوش',
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(toItem);
  }

  const [interests, history, bookmarks, feedback] = await Promise.all([
    prisma.userInterest.findMany({ where: { userId } }),
    prisma.readingHistory.findMany({ where: { userId }, select: { contentId: true, progress: true } }),
    prisma.bookmark.findMany({ where: { userId }, select: { contentId: true } }),
    prisma.recommendationFeedback.findMany({ where: { userId } }),
  ]);

  const seen = new Set([...history.map((h) => h.contentId), ...bookmarks.map((b) => b.contentId)]);
  const notRelevant = new Set(feedback.filter((f) => !f.relevant).map((f) => f.contentId));
  const seedIds = [...new Set([...bookmarks.map((b) => b.contentId), ...history.filter((h) => h.progress > 0.4).map((h) => h.contentId)])];

  // Content-based: profile vector = weighted centroid of consumed docs + interest topics
  const profile: SparseVector = {};
  const addVec = (v: SparseVector, w: number) => { for (const [t, val] of Object.entries(v)) profile[t] = (profile[t] || 0) + val * w; };
  corpus.docs.forEach((d) => { if (seedIds.includes(d.id)) addVec(d.vec, 1); });
  interests.forEach((i) => {
    const toks = tokenize(i.topic.replace(/-/g, ' '));
    toks.forEach((t) => { profile[t] = (profile[t] || 0) + i.weight * 0.5; });
  });
  const profileNorm = Math.sqrt(Object.values(profile).reduce((s, v) => s + v * v, 0)) || 1;
  const hasProfile = Object.keys(profile).length > 0;

  const collab = await collaborativeScores(seedIds);
  const maxCollab = Math.max(1e-6, ...collab.values());
  const interestMap = new Map(interests.map((i) => [i.topic, i.weight]));

  const scored = pool
    .filter((d) => !notRelevant.has(d.id))
    .map((d) => {
      const contentSim = hasProfile ? cosine(profile, profileNorm, d.vec, d.norm) : 0;
      const topicBoost = Math.max(0, ...d.tagSlugs.map((t) => interestMap.get(t) ?? 0), interestMap.get(d.categorySlug ?? '') ?? 0);
      const collabScore = (collab.get(d.id) ?? 0) / maxCollab;
      const pop = d.trendScore / maxTrend;
      const fresh = freshness(d);
      let score =
        settings.wContent * (contentSim * 0.7 + topicBoost * 0.3) +
        settings.wCollaborative * collabScore +
        settings.wPopularity * pop +
        settings.wFreshness * fresh;
      if (seen.has(d.id)) score *= 0.25; // strong penalty, not exclusion (allows "continue reading")

      const strategy = contentSim > 0.05 || topicBoost > 0.1 ? (collabScore > 0.2 ? 'HYBRID' : 'CONTENT') : collabScore > 0 ? 'COLLAB' : 'POPULARITY';
      const topTopic = d.tags.find((t, i) => (interestMap.get(d.tagSlugs[i]) ?? 0) > 0.15);
      const reason =
        strategy === 'CONTENT' || strategy === 'HYBRID'
          ? topTopic ? `چون به «${topTopic}» علاقه نشان داده‌اید` : 'شبیه مطالبی که خوانده‌اید'
          : strategy === 'COLLAB' ? 'کاربران با علایق مشابه شما این را خوانده‌اند' : 'محبوب در کاوش';
      return { d, score, strategy, reason };
    })
    .sort((a, b) => b.score - a.score);

  // Diversity: at most 3 items from the same category in the top list (serendipity guard)
  const out: typeof scored = [];
  const catCount = new Map<string, number>();
  for (const s of scored) {
    const c = s.d.categorySlug ?? 'none';
    if ((catCount.get(c) ?? 0) >= 3) continue;
    catCount.set(c, (catCount.get(c) ?? 0) + 1);
    out.push(s);
    if (out.length >= limit) break;
  }
  return out.map(toItem);
}

function freshness(d: { publishedAt: Date | null }) {
  if (!d.publishedAt) return 0;
  const days = (Date.now() - d.publishedAt.getTime()) / 864e5;
  return 1 / (1 + days / 45);
}

function toItem({ d, score, strategy, reason }: { d: Doc; score: number; strategy: string; reason: string }): RecoItem {
  return {
    id: d.id, type: d.type, slug: d.slug, title: d.title, excerpt: d.excerpt, coverUrl: d.coverUrl,
    category: d.category, tags: d.tags.slice(0, 4), readingTime: d.readingTime, views: d.views,
    score: Math.round(score * 1000) / 1000, strategy, reason,
  };
}

/** "Similar to this" — pure content-based item-to-item similarity. */
export async function similarTo(contentId: string, limit = 4, types?: string[]): Promise<RecoItem[]> {
  const corpus = await buildCorpus();
  const target = corpus.docs.find((d) => d.id === contentId);
  if (!target) return [];
  return corpus.docs
    .filter((d) => d.id !== contentId && (!types?.length || types.includes(d.type)))
    .map((d) => {
      const sim = cosine(target.vec, target.norm, d.vec, d.norm);
      const sharedTags = d.tagSlugs.filter((t) => target.tagSlugs.includes(t)).length;
      const sameCat = d.categorySlug && d.categorySlug === target.categorySlug ? 0.15 : 0;
      return { d, score: sim + sharedTags * 0.08 + sameCat, strategy: 'CONTENT', reason: sharedTags ? 'موضوع مشترک' : 'محتوای مشابه' };
    })
    .filter((s) => s.score > 0.02)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(toItem);
}

export async function trending(limit = 6, types?: string[]): Promise<RecoItem[]> {
  const corpus = await buildCorpus();
  return corpus.docs
    .filter((d) => !types?.length || types.includes(d.type))
    .sort((a, b) => b.trendScore - a.trendScore)
    .slice(0, limit)
    .map((d) => toItem({ d, score: d.trendScore, strategy: 'POPULARITY', reason: 'پرطرفدار این روزها' }));
}
