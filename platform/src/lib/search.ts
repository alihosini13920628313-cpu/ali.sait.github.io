import { prisma } from './db';
import {
  bm25, buildIdf, normalizeText, tokenize, trigramSimilarity, highlight,
} from './text';

export type SearchHit = {
  id: string;
  type: string;
  slug: string;
  title: string;
  excerpt: string;
  snippet: string;
  href: string;
  category: string | null;
  tags: string[];
  score: number;
  readingTime: number;
  views: number;
  publishedAt: string | null;
  visibility: string;
};

export type SearchFilters = {
  q: string;
  types?: string[];
  category?: string;
  tag?: string;
  sort?: 'relevance' | 'newest' | 'popular' | 'trending';
  page?: number;
  size?: number;
};

const hrefFor = (type: string, slug: string) =>
  ({
    ARTICLE: `/articles/${slug}`,
    RESEARCH: `/research/${slug}`,
    PROJECT: `/projects/${slug}`,
    PROGRAM: `/programs/${slug}`,
    TUTORIAL: `/tutorials/${slug}`,
    DOC: `/docs/${slug}`,
  })[type] || `/${slug}`;

type IndexDoc = {
  id: string; type: string; slug: string; title: string; excerpt: string; body: string;
  category: string | null; categorySlug: string | null; tags: string[]; tagSlugs: string[];
  tokens: string[]; views: number; trendScore: number; readingTime: number;
  publishedAt: Date | null; visibility: string;
};

/** In-memory inverted index, rebuilt lazily. Swap for Postgres FTS / OpenSearch at scale. */
let INDEX: { docs: IndexDoc[]; idf: Record<string, number>; avgLen: number; builtAt: number } | null = null;
const TTL = 60_000;

export async function buildIndex(force = false) {
  if (INDEX && !force && Date.now() - INDEX.builtAt < TTL) return INDEX;
  const rows = await prisma.content.findMany({
    where: { status: 'PUBLISHED' },
    include: { category: true, tags: { include: { tag: true } } },
  });
  const docs: IndexDoc[] = rows.map((r) => {
    const tags = r.tags.map((t) => t.tag.name);
    const tagSlugs = r.tags.map((t) => t.tag.slug);
    const text = [r.title, r.subtitle, r.excerpt, r.keywords, r.category?.name, tags.join(' '), r.body]
      .filter(Boolean).join(' \n ');
    return {
      id: r.id, type: r.type, slug: r.slug, title: r.title, excerpt: r.excerpt, body: r.body,
      category: r.category?.name ?? null, categorySlug: r.category?.slug ?? null, tags, tagSlugs,
      tokens: tokenize(text), views: r.views, trendScore: r.trendScore, readingTime: r.readingTime,
      publishedAt: r.publishedAt, visibility: r.visibility,
    };
  });
  const idf = buildIdf(docs.map((d) => d.tokens));
  const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / (docs.length || 1);
  INDEX = { docs, idf, avgLen, builtAt: Date.now() };
  return INDEX;
}

export const invalidateIndex = () => { INDEX = null; };

/** Expand query terms that don't exist in the vocabulary to their closest match (typo tolerance). */
function expandQuery(tokens: string[], idf: Record<string, number>): string[] {
  const vocab = Object.keys(idf);
  const out: string[] = [];
  for (const t of tokens) {
    out.push(t);
    if (idf[t] !== undefined) continue;
    let best = '', bestScore = 0;
    for (const v of vocab) {
      if (Math.abs(v.length - t.length) > 3) continue;
      const s = trigramSimilarity(t, v);
      if (s > bestScore) { bestScore = s; best = v; }
    }
    if (best && bestScore >= 0.45) out.push(best);
  }
  return out;
}

export async function search(filters: SearchFilters) {
  const { q, types, category, tag, sort = 'relevance', page = 1, size = 10 } = filters;
  const idx = await buildIndex();
  const qTokens = tokenize(q);
  const expanded = qTokens.length ? expandQuery(qTokens, idx.idf) : [];
  const qNorm = normalizeText(q);

  let scored = idx.docs
    .filter((d) => (!types?.length || types.includes(d.type)))
    .filter((d) => (!category || d.categorySlug === category))
    .filter((d) => (!tag || d.tagSlugs.includes(tag)))
    .map((d) => {
      let score = expanded.length ? bm25(expanded, d.tokens, idx.idf, idx.avgLen) : 1;
      const titleNorm = normalizeText(d.title);
      if (qNorm && titleNorm.includes(qNorm)) score += 6;          // exact phrase in title
      else if (qNorm && titleNorm.startsWith(qNorm)) score += 4;
      if (qNorm && d.tags.some((t) => normalizeText(t) === qNorm)) score += 3;
      if (qNorm && normalizeText(d.excerpt).includes(qNorm)) score += 1.5;
      score += Math.log1p(d.views) * 0.15 + d.trendScore * 0.05;   // mild popularity prior
      return { d, score };
    })
    .filter((s) => (expanded.length ? s.score > 0.15 : true));

  if (sort === 'newest') scored.sort((a, b) => (b.d.publishedAt?.getTime() ?? 0) - (a.d.publishedAt?.getTime() ?? 0));
  else if (sort === 'popular') scored.sort((a, b) => b.d.views - a.d.views);
  else if (sort === 'trending') scored.sort((a, b) => b.d.trendScore - a.d.trendScore);
  else scored.sort((a, b) => b.score - a.score);

  const total = scored.length;
  const slice = scored.slice((page - 1) * size, page * size);

  const hits: SearchHit[] = slice.map(({ d, score }) => ({
    id: d.id, type: d.type, slug: d.slug, title: d.title, excerpt: d.excerpt,
    snippet: highlight(d.body || d.excerpt, q),
    href: hrefFor(d.type, d.slug), category: d.category, tags: d.tags,
    score: Math.round(score * 1000) / 1000, readingTime: d.readingTime, views: d.views,
    publishedAt: d.publishedAt?.toISOString() ?? null, visibility: d.visibility,
  }));

  const facets = {
    types: countBy(scored.map((s) => s.d.type)),
    categories: countBy(scored.map((s) => s.d.category).filter(Boolean) as string[]),
    tags: countBy(scored.flatMap((s) => s.d.tags)).slice(0, 20),
  };

  return { hits, total, page, size, pages: Math.ceil(total / size) || 1, facets, corrected: expanded.filter((t) => !qTokens.includes(t)) };
}

function countBy(arr: string[]) {
  const m = new Map<string, number>();
  arr.forEach((a) => m.set(a, (m.get(a) || 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }));
}

/** Fast autocomplete: titles + tags + categories, prefix & fuzzy. */
export async function autocomplete(q: string, limit = 8) {
  if (!q.trim()) return [];
  const idx = await buildIndex();
  const qn = normalizeText(q);
  const pool: { label: string; kind: string; href: string; score: number }[] = [];

  for (const d of idx.docs) {
    const tn = normalizeText(d.title);
    let s = 0;
    if (tn.startsWith(qn)) s = 3;
    else if (tn.includes(qn)) s = 2;
    else {
      const sim = trigramSimilarity(qn, tn);
      if (sim > 0.35) s = sim;
    }
    if (s > 0) pool.push({ label: d.title, kind: d.type, href: hrefFor(d.type, d.slug), score: s + Math.log1p(d.views) * 0.05 });
  }
  const tagSet = new Map<string, string>();
  idx.docs.forEach((d) => d.tags.forEach((t, i) => tagSet.set(t, d.tagSlugs[i])));
  tagSet.forEach((slug, name) => {
    const n = normalizeText(name);
    if (n.startsWith(qn) || trigramSimilarity(qn, n) > 0.5) {
      pool.push({ label: name, kind: 'TAG', href: `/search?tag=${slug}`, score: 1.8 });
    }
  });

  return pool.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Popular / trending search terms for the analytics dashboard and empty search state. */
export async function searchTrends(limit = 10) {
  const rows = await prisma.searchQuery.groupBy({
    by: ['normalized'],
    _count: { normalized: true },
    orderBy: { _count: { normalized: 'desc' } },
    take: limit,
  });
  return rows.map((r) => ({ query: r.normalized, count: r._count.normalized }));
}
