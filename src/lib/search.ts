'use client';
/**
 * Client-side search over the JSON data layer.
 *
 * Deliberately mirrors the server engine's contract (`SearchResult`) so that
 * switching to a backend later is a one-line change inside `runSearch`:
 *     const res = await fetch(`/api/search?q=${q}`)
 * …with no component changes required.
 */
import { bm25, buildIdf, normalizeText, tokenize, trigramSimilarity } from './text';
import { buildSearchDocs, type SearchDoc } from './content';
import type { Locale } from '@/i18n/LocaleProvider';

export type SearchHit = SearchDoc & { score: number };
export type SearchResult = {
  hits: SearchHit[];
  total: number;
  corrected: string[];
  facets: { kinds: { value: string; count: number }[]; categories: { value: string; count: number }[] };
};

type Indexed = { doc: SearchDoc; tokens: Record<Locale, string[]> };

let INDEX: { docs: Indexed[]; idf: Record<Locale, Record<string, number>>; avgLen: Record<Locale, number> } | null = null;

function buildIndex() {
  if (INDEX) return INDEX;
  const docs: Indexed[] = buildSearchDocs().map((doc) => ({
    doc,
    tokens: {
      fa: tokenize([doc.title.fa, doc.description.fa, doc.category, doc.tags.join(' ')].filter(Boolean).join(' ')),
      en: tokenize([doc.title.en, doc.description.en, doc.category, doc.tags.join(' ')].filter(Boolean).join(' ')),
    },
  }));
  const idf = {
    fa: buildIdf(docs.map((d) => d.tokens.fa)),
    en: buildIdf(docs.map((d) => d.tokens.en)),
  };
  const avgLen = {
    fa: docs.reduce((s, d) => s + d.tokens.fa.length, 0) / (docs.length || 1),
    en: docs.reduce((s, d) => s + d.tokens.en.length, 0) / (docs.length || 1),
  };
  INDEX = { docs, idf, avgLen };
  return INDEX;
}

/** Maps an unknown query term to the closest known term (typo tolerance). */
function expand(tokens: string[], idf: Record<string, number>): { terms: string[]; corrected: string[] } {
  const vocab = Object.keys(idf);
  const terms: string[] = [];
  const corrected: string[] = [];
  for (const t of tokens) {
    terms.push(t);
    if (idf[t] !== undefined) continue;
    let best = '', bestScore = 0;
    for (const v of vocab) {
      if (Math.abs(v.length - t.length) > 3) continue;
      const s = trigramSimilarity(t, v);
      if (s > bestScore) { bestScore = s; best = v; }
    }
    if (best && bestScore >= 0.45) { terms.push(best); corrected.push(best); }
  }
  return { terms, corrected };
}

export function runSearch(
  query: string,
  locale: Locale,
  filters: { kind?: string; category?: string } = {},
): SearchResult {
  const idx = buildIndex();
  const qTokens = tokenize(query);
  const qNorm = normalizeText(query);
  const { terms, corrected } = qTokens.length ? expand(qTokens, idx.idf[locale]) : { terms: [], corrected: [] };

  const scored = idx.docs
    .filter((d) => (!filters.kind || d.doc.kind === filters.kind))
    .filter((d) => (!filters.category || d.doc.category === filters.category))
    .map(({ doc, tokens }) => {
      // Search both languages so an English query still finds a Persian entry and vice versa.
      let score = terms.length
        ? Math.max(
            bm25(terms, tokens[locale], idx.idf[locale], idx.avgLen[locale]),
            bm25(terms, tokens[locale === 'fa' ? 'en' : 'fa'], idx.idf[locale === 'fa' ? 'en' : 'fa'], idx.avgLen[locale === 'fa' ? 'en' : 'fa']) * 0.8,
          )
        : 1;
      if (qNorm) {
        const titles = [normalizeText(doc.title.fa), normalizeText(doc.title.en)];
        if (titles.some((t) => t === qNorm)) score += 8;
        else if (titles.some((t) => t.startsWith(qNorm))) score += 5;
        else if (titles.some((t) => t.includes(qNorm))) score += 3;
        if (doc.tags.some((t) => normalizeText(t) === qNorm)) score += 2.5;
        if (doc.category && normalizeText(doc.category).includes(qNorm)) score += 1.5;
      }
      return { ...doc, score: Math.round(score * 1000) / 1000 };
    })
    .filter((h) => (terms.length ? h.score > 0.15 : true))
    .sort((a, b) => b.score - a.score || (b.date ?? '').localeCompare(a.date ?? ''));

  const count = (vals: (string | undefined)[]) => {
    const m = new Map<string, number>();
    vals.forEach((v) => v && m.set(v, (m.get(v) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([value, c]) => ({ value, count: c }));
  };

  return {
    hits: scored,
    total: scored.length,
    corrected: [...new Set(corrected)],
    facets: { kinds: count(scored.map((h) => h.kind)), categories: count(scored.map((h) => h.category)) },
  };
}

/** Lightweight autocomplete for the navbar. */
export function autocomplete(query: string, locale: Locale, limit = 6): SearchHit[] {
  if (query.trim().length < 2) return [];
  return runSearch(query, locale).hits.slice(0, limit);
}
