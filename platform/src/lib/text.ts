/**
 * KAVOSH text pipeline — Persian/English aware normalization, tokenization,
 * stemming-lite, trigram similarity (typo tolerance) and BM25 ranking.
 * Pure TypeScript, zero dependencies, works with SQLite or Postgres alike.
 */

const ZWNJ = /\u200c/g;
const ARABIC_YEH = /[\u064A\u0649]/g;
const ARABIC_KAF = /[\u0643]/g;
const DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g;
const PERSIAN_DIGITS = /[\u06F0-\u06F9\u0660-\u0669]/g;

const FA_STOP = new Set([
  'و','در','به','از','که','این','آن','را','با','های','برای','یک','است','هم','تا','بر','می','شود','شده','کرد','کند',
  'ها','یا','اما','اگر','نیز','چه','بود','باشد','دارد','دارند','خود','ما','شما','آنها','بین','روی','بدون','دیگر','بیشتر',
]);
const EN_STOP = new Set([
  'the','a','an','and','or','of','to','in','on','for','with','is','are','was','were','be','been','by','as','at','that',
  'this','it','from','we','you','they','can','will','has','have','had','not','but','if','then','than','such','into','其',
]);

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(DIACRITICS, '')
    .replace(ARABIC_YEH, 'ی')
    .replace(ARABIC_KAF, 'ک')
    .replace(ZWNJ, ' ')
    .replace(PERSIAN_DIGITS, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/[\u0640]/g, '')
    .replace(/[^\p{L}\p{N}\s+#.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Very light suffix stripping — safe for search recall in fa/en. */
export function stem(token: string): string {
  let t = token;
  if (/^[\u0600-\u06FF]+$/.test(t)) {
    t = t.replace(/(های|هایی|هایم|هایت|هایش|تر|ترین|ها|ی|ات|ان)$/u, '');
    if (t.length < 2) return token;
    return t;
  }
  t = t.replace(/(ing|edly|edness|ies|ied|es|ed|s)$/u, (m) => (t.length - m.length >= 3 ? '' : m));
  return t;
}

export function tokenize(text: string, { keepStop = false } = {}): string[] {
  return normalizeText(text)
    .split(/[\s._/,-]+/)
    .filter((t) => t.length > 1 && (keepStop || (!FA_STOP.has(t) && !EN_STOP.has(t))))
    .map(stem)
    .filter(Boolean);
}

export function trigrams(s: string): Set<string> {
  const t = `  ${normalizeText(s)}  `;
  const out = new Set<string>();
  for (let i = 0; i < t.length - 2; i++) out.add(t.slice(i, i + 3));
  return out;
}

/** Jaccard trigram similarity — the typo tolerance backbone (0..1). */
export function trigramSimilarity(a: string, b: string): number {
  const A = trigrams(a), B = trigrams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((g) => { if (B.has(g)) inter++; });
  return inter / (A.size + B.size - inter);
}

export function levenshtein(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array(b.length + 1).fill(0).map((_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0];
    prev[0] = i;
    let rowMin = prev[0];
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
      rowMin = Math.min(rowMin, prev[j]);
    }
    if (rowMin > max) return max + 1;
  }
  return prev[b.length];
}

/* ────────────────── TF-IDF vector space (used by search + RAG + reco) ────────────────── */

export type SparseVector = Record<string, number>;

export function termFrequency(tokens: string[]): SparseVector {
  const tf: SparseVector = {};
  for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
  return tf;
}

export function buildIdf(docsTokens: string[][]): SparseVector {
  const df: SparseVector = {};
  for (const tokens of docsTokens) {
    for (const t of new Set(tokens)) df[t] = (df[t] || 0) + 1;
  }
  const N = docsTokens.length || 1;
  const idf: SparseVector = {};
  for (const [t, d] of Object.entries(df)) idf[t] = Math.log(1 + (N - d + 0.5) / (d + 0.5));
  return idf;
}

export function tfidfVector(tokens: string[], idf: SparseVector): { vec: SparseVector; norm: number } {
  const tf = termFrequency(tokens);
  const len = tokens.length || 1;
  const vec: SparseVector = {};
  for (const [t, f] of Object.entries(tf)) {
    const w = (f / len) * (idf[t] ?? Math.log(2));
    if (w > 0) vec[t] = w;
  }
  const norm = Math.sqrt(Object.values(vec).reduce((s, v) => s + v * v, 0)) || 1;
  return { vec, norm };
}

export function cosine(a: SparseVector, aNorm: number, b: SparseVector, bNorm: number): number {
  const [small, big] = Object.keys(a).length < Object.keys(b).length ? [a, b] : [b, a];
  let dot = 0;
  for (const [t, w] of Object.entries(small)) {
    const o = big[t];
    if (o) dot += w * o;
  }
  return dot / (aNorm * bNorm || 1);
}

/** Okapi BM25 scoring for one document. */
export function bm25(
  queryTokens: string[],
  docTokens: string[],
  idf: SparseVector,
  avgDocLen: number,
  k1 = 1.5,
  b = 0.75,
): number {
  const tf = termFrequency(docTokens);
  const dl = docTokens.length || 1;
  let score = 0;
  for (const q of new Set(queryTokens)) {
    const f = tf[q] || 0;
    if (!f) continue;
    score += (idf[q] ?? Math.log(2)) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * dl) / (avgDocLen || 1))));
  }
  return score;
}

export function readingTimeMinutes(text: string): number {
  const words = normalizeText(text).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function highlight(text: string, query: string, radius = 120): string {
  const norm = normalizeText(text);
  const q = tokenize(query)[0];
  if (!q) return text.slice(0, radius * 2);
  const idx = norm.indexOf(q);
  if (idx < 0) return text.slice(0, radius * 2);
  const start = Math.max(0, idx - radius);
  return (start > 0 ? '…' : '') + text.slice(start, idx + radius) + '…';
}
