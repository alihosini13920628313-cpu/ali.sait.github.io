import { describe, it, expect } from 'vitest';
import {
  normalizeText, tokenize, trigramSimilarity, levenshtein, buildIdf, tfidfVector, cosine, bm25, readingTimeMinutes,
} from '@/lib/text';

describe('Persian/English text normalization', () => {
  it('unifies Arabic yeh and kaf with Persian forms', () => {
    expect(normalizeText('يادگيري')).toBe(normalizeText('یادگیری'));
    expect(normalizeText('كاوش')).toBe(normalizeText('کاوش'));
  });
  it('strips diacritics and converts Persian digits', () => {
    expect(normalizeText('مُحَمَّد')).toBe('محمد');
    expect(normalizeText('۱۴۰۵')).toBe('1405');
  });
  it('treats ZWNJ as a separator', () => {
    expect(normalizeText('می‌شود')).toBe('می شود');
  });
  it('lowercases latin text', () => {
    expect(normalizeText('Machine LEARNING')).toBe('machine learning');
  });
});

describe('tokenizer', () => {
  it('removes stopwords in both languages', () => {
    expect(tokenize('the machine and learning')).not.toContain('the');
    expect(tokenize('یادگیری ماشین در این حوزه')).not.toContain('در');
  });
  it('keeps meaningful terms', () => {
    const t = tokenize('یادگیری عمیق و شبکه عصبی');
    expect(t.length).toBeGreaterThan(2);
  });
});

describe('fuzzy matching (typo tolerance)', () => {
  it('scores near-identical strings highly', () => {
    expect(trigramSimilarity('recommendation', 'recomendation')).toBeGreaterThan(0.6);
  });
  it('scores unrelated strings low', () => {
    expect(trigramSimilarity('recommendation', 'cybersecurity')).toBeLessThan(0.2);
  });
  it('computes bounded edit distance', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('abc', 'abcdefghij', 3)).toBe(4); // early exit above max
  });
});

describe('vector space model', () => {
  const docs = [
    tokenize('machine learning models train on data'),
    tokenize('deep learning neural networks'),
    tokenize('cybersecurity threats and defense'),
  ];
  const idf = buildIdf(docs);

  it('gives rare terms a higher idf than common ones', () => {
    expect(idf['cybersecur'] ?? idf['cybersecurity']).toBeGreaterThan(idf['learn'] ?? 0);
  });

  it('cosine similarity is highest for the closest document', () => {
    const q = tfidfVector(tokenize('deep neural networks'), idf);
    const scores = docs.map((d) => {
      const v = tfidfVector(d, idf);
      return cosine(q.vec, q.norm, v.vec, v.norm);
    });
    expect(scores[1]).toBeGreaterThan(scores[0]);
    expect(scores[1]).toBeGreaterThan(scores[2]);
  });

  it('cosine of a vector with itself is ~1', () => {
    const v = tfidfVector(docs[0], idf);
    expect(cosine(v.vec, v.norm, v.vec, v.norm)).toBeCloseTo(1, 5);
  });

  it('bm25 ranks the matching document above the unrelated one', () => {
    const avg = docs.reduce((s, d) => s + d.length, 0) / docs.length;
    const q = tokenize('cybersecurity defense');
    expect(bm25(q, docs[2], idf, avg)).toBeGreaterThan(bm25(q, docs[0], idf, avg));
  });
});

describe('reading time', () => {
  it('scales with word count', () => {
    expect(readingTimeMinutes('word '.repeat(200))).toBe(1);
    expect(readingTimeMinutes('word '.repeat(1000))).toBe(5);
  });
  it('never returns zero', () => {
    expect(readingTimeMinutes('hi')).toBe(1);
  });
});
