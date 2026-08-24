/**
 * KAVOSH AI layer — Retrieval Augmented Generation over the site's own knowledge base.
 * Retrieval is always local & deterministic (TF-IDF + BM25 hybrid over KnowledgeChunk).
 * Generation: an OpenAI-compatible endpoint when AI_API_KEY is set, otherwise a
 * grounded extractive synthesizer. Either way the assistant NEVER invents facts:
 * with no relevant chunks it explicitly says it doesn't know.
 */
import { prisma } from './db';
import { env } from './env';
import { bm25, buildIdf, cosine, tfidfVector, tokenize, type SparseVector } from './text';

export type Source = { id: string; title: string; href: string | null; score: number; snippet: string };

const CHUNK_CHARS = 1100;
const CHUNK_OVERLAP = 150;

export function chunkText(text: string, size = CHUNK_CHARS, overlap = CHUNK_OVERLAP): string[] {
  const clean = text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (clean.length <= size) return clean ? [clean] : [];
  const paras = clean.split(/\n\n+/);
  const chunks: string[] = [];
  let buf = '';
  for (const p of paras) {
    if ((buf + '\n\n' + p).length > size && buf) {
      chunks.push(buf.trim());
      buf = buf.slice(Math.max(0, buf.length - overlap)) + '\n\n' + p;
    } else {
      buf = buf ? buf + '\n\n' + p : p;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.flatMap((c) =>
    c.length <= size * 1.6 ? [c] : (c.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) ?? [c]),
  );
}

const hrefFor = (type: string, slug: string) =>
  ({ ARTICLE: `/articles/${slug}`, RESEARCH: `/research/${slug}`, PROJECT: `/projects/${slug}`, PROGRAM: `/programs/${slug}`, TUTORIAL: `/tutorials/${slug}` })[type] || `/${slug}`;

/** Rebuild the whole knowledge base index from published content + docs. */
export async function reindexKnowledgeBase() {
  const contents = await prisma.content.findMany({
    where: { status: 'PUBLISHED' },
    include: { category: true, tags: { include: { tag: true } } },
  });

  const staged: { contentId: string | null; source: string; title: string; href: string | null; text: string }[] = [];

  for (const c of contents) {
    const payload = safeJson(c.payload);
    const structured = Object.entries(payload)
      .filter(([, v]) => typeof v === 'string' && (v as string).length > 40)
      .map(([k, v]) => `${k}:\n${v}`)
      .join('\n\n');
    const meta = `نوع: ${c.type} | دسته: ${c.category?.name ?? '-'} | برچسب‌ها: ${c.tags.map((t) => t.tag.name).join('، ')} | نسخه: ${c.version}`;
    const full = [`# ${c.title}`, c.subtitle, meta, c.excerpt, c.body, structured].filter(Boolean).join('\n\n');
    chunkText(full).forEach((text, i) =>
      staged.push({
        contentId: c.id,
        source: `content:${c.id}#${i}`,
        title: c.title,
        href: hrefFor(c.type, c.slug),
        text,
      }),
    );
  }

  // Site self-knowledge so the assistant can answer "how does this site work?"
  for (const f of SITE_FAQ) {
    staged.push({ contentId: null, source: `faq:${f.id}`, title: f.q, href: f.href ?? null, text: `${f.q}\n\n${f.a}` });
  }

  const tokenLists = staged.map((s) => tokenize(s.text));
  const idf = buildIdf(tokenLists);

  await prisma.knowledgeChunk.deleteMany({});
  const rows = staged.map((s, i) => {
    const { vec, norm } = tfidfVector(tokenLists[i], idf);
    return {
      contentId: s.contentId, source: s.source, title: s.title, href: s.href, text: s.text,
      tokens: tokenLists[i].length, vector: JSON.stringify(vec), norm,
    };
  });
  for (let i = 0; i < rows.length; i += 100) {
    await prisma.knowledgeChunk.createMany({ data: rows.slice(i, i + 100) });
  }
  IDF_CACHE = { idf, builtAt: Date.now() };
  return { chunks: rows.length, documents: contents.length };
}

let IDF_CACHE: { idf: SparseVector; builtAt: number } | null = null;

async function getIdf(): Promise<SparseVector> {
  if (IDF_CACHE && Date.now() - IDF_CACHE.builtAt < 300_000) return IDF_CACHE.idf;
  const chunks = await prisma.knowledgeChunk.findMany({ select: { text: true } });
  const idf = buildIdf(chunks.map((c) => tokenize(c.text)));
  IDF_CACHE = { idf, builtAt: Date.now() };
  return idf;
}

/** Hybrid retrieval: cosine(TF-IDF) + BM25 lexical, deduped per document. */
export async function retrieve(query: string, topK = 6): Promise<Source[]> {
  const chunks = await prisma.knowledgeChunk.findMany();
  if (!chunks.length) return [];
  const idf = await getIdf();
  const qTokens = tokenize(query);
  if (!qTokens.length) return [];
  const { vec: qVec, norm: qNorm } = tfidfVector(qTokens, idf);
  const avgLen = chunks.reduce((s, c) => s + c.tokens, 0) / chunks.length;

  const scored = chunks
    .map((c) => {
      const vec = safeJson(c.vector) as SparseVector;
      const dense = cosine(qVec, qNorm, vec, c.norm || 1);
      const lexical = bm25(qTokens, tokenize(c.text), idf, avgLen) / 10;
      return { c, score: dense * 0.65 + lexical * 0.35 };
    })
    .filter((s) => s.score > 0.02)
    .sort((a, b) => b.score - a.score);

  const seenDoc = new Set<string>();
  const out: Source[] = [];
  for (const s of scored) {
    const docKey = s.c.contentId ?? s.c.source;
    if (seenDoc.has(docKey) && out.length >= 3) continue;
    seenDoc.add(docKey);
    out.push({
      id: s.c.id, title: s.c.title, href: s.c.href,
      score: Math.round(s.score * 1000) / 1000,
      snippet: s.c.text.slice(0, 700),
    });
    if (out.length >= topK) break;
  }
  return out;
}

export async function getAISettings() {
  return (
    (await prisma.aISetting.findUnique({ where: { id: 'singleton' } })) ??
    (await prisma.aISetting.create({
      data: { id: 'singleton', systemPrompt: DEFAULT_SYSTEM_PROMPT },
    }))
  );
}

export const DEFAULT_SYSTEM_PROMPT = `تو دستیار هوشمند پلتفرم پژوهشی «کاوش» هستی.
قوانین قطعی:
۱. فقط بر اساس «منابع» ارائه‌شده پاسخ بده.
۲. اگر پاسخ در منابع نبود، صریح بگو که در محتوای سایت اطلاعاتی یافت نشد و پیشنهاد جست‌وجو یا موضوع نزدیک بده.
۳. هرگز اطلاعات ساختگی، آمار جعلی یا لینک غیرواقعی تولید نکن.
۴. پاسخ کوتاه، دقیق، ساختارمند و به زبان پرسش کاربر باشد.
۵. در پایان به منابع استفاده‌شده با عنوانشان ارجاع بده.`;

/** Grounded answer. Uses an LLM if configured; otherwise extractive summarization of retrieved chunks. */
export async function answer(query: string, opts: { topK?: number; history?: { role: string; content: string }[] } = {}) {
  const settings = await getAISettings();
  const t0 = Date.now();
  const sources = await retrieve(query, opts.topK ?? settings.topK);

  if (!sources.length) {
    return {
      answer:
        'در محتوای فعلی سایت پاسخی برای این پرسش پیدا نکردم. می‌توانید عبارت دیگری را جست‌وجو کنید، یا از من درباره‌ی مقالات، تحقیقات، پروژه‌ها و ابزارهای منتشرشده در کاوش بپرسید.',
      sources: [] as Source[],
      grounded: false,
      latencyMs: Date.now() - t0,
    };
  }

  const context = sources.map((s, i) => `[منبع ${i + 1}] ${s.title}\n${s.snippet}`).join('\n\n---\n\n');

  if (env.AI_API_KEY) {
    try {
      const res = await fetch(`${env.AI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.AI_API_KEY}` },
        body: JSON.stringify({
          model: env.AI_MODEL,
          temperature: settings.temperature,
          max_tokens: settings.maxTokens,
          messages: [
            { role: 'system', content: settings.systemPrompt || DEFAULT_SYSTEM_PROMPT },
            ...(opts.history ?? []).slice(-6),
            { role: 'user', content: `پرسش: ${query}\n\nمنابع:\n${context}` },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) return { answer: text, sources, grounded: true, latencyMs: Date.now() - t0 };
      }
    } catch (e) {
      console.error('[ai] provider failed, falling back to extractive', e);
    }
  }

  return { answer: extractiveAnswer(query, sources), sources, grounded: true, latencyMs: Date.now() - t0 };
}

/**
 * Deterministic, fully local fallback used when no LLM key is configured.
 * Extractive summarisation: ranks *content* sentences (metadata lines, headings,
 * code fences and near-duplicates are filtered out) against the query, then
 * assembles a readable answer with per-sentence source attribution.
 */
const META_LINE = /^(نوع:|برچسب|نسخه:|دسته:|#{1,6}\s)|(\|\s*نسخه)|(^\s*[-|]{3,})/;

function extractiveAnswer(query: string, sources: Source[]): string {
  const qTokens = new Set(tokenize(query));
  const sentences: { text: string; score: number; src: number }[] = [];

  sources.forEach((s, i) => {
    s.snippet
      .replace(/```[\s\S]*?(```|$)/g, ' ')       // drop code blocks
      .split(/\n+/)
      .filter((line) => !META_LINE.test(line.trim()))
      .join(' ')
      .split(/(?<=[.!?؟])\s+/)
      .map((x) => x.replace(/\s+/g, ' ').trim())
      .filter((x) => x.length > 60 && x.length < 380 && !META_LINE.test(x))
      .forEach((text) => {
        const toks = tokenize(text);
        if (toks.length < 6) return;
        const overlap = toks.filter((t) => qTokens.has(t)).length;
        if (!overlap) return;
        // coverage × specificity × source relevance, with a mild length prior
        const score = (overlap / Math.sqrt(toks.length)) * (1 + s.score) * (1 + Math.min(toks.length, 40) / 200);
        sentences.push({ text, score, src: i + 1 });
      });
  });

  // De-duplicate near-identical sentences (same leading 40 normalized chars)
  const seen = new Set<string>();
  const ranked = sentences
    .sort((a, b) => b.score - a.score)
    .filter((s) => {
      const key = tokenize(s.text).slice(0, 6).join(' ');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  // Prefer covering more than one source when possible
  const chosen: typeof ranked = [];
  const perSource = new Map<number, number>();
  for (const s of ranked) {
    if ((perSource.get(s.src) ?? 0) >= 2) continue;
    perSource.set(s.src, (perSource.get(s.src) ?? 0) + 1);
    chosen.push(s);
    if (chosen.length >= 4) break;
  }

  const sourceList = sources.map((s, i) => `[${i + 1}] ${s.title}`).join('\n');

  if (!chosen.length) {
    return `پاسخ مستقیمی برای این پرسش در متن‌ها پیدا نکردم، اما این منابع به موضوع شما نزدیک‌اند:\n\n${sources
      .map((s, i) => `${i + 1}. ${s.title}`)
      .join('\n')}\n\nاگر پرسش را کمی مشخص‌تر بنویسید، می‌توانم دقیق‌تر پاسخ دهم.`;
  }

  const body = chosen.map((t) => `• ${t.text} [منبع ${t.src}]`).join('\n\n');
  return `بر اساس محتوای منتشرشده در کاوش:\n\n${body}\n\n───\nمنابع:\n${sourceList}`;
}

function safeJson(v: string): Record<string, unknown> {
  try { return JSON.parse(v || '{}'); } catch { return {}; }
}

export const SITE_FAQ = [
  { id: 'about', q: 'کاوش چیست؟', a: 'کاوش یک پلتفرم شخصی پژوهش و نوآوری است که پروژه‌های نرم‌افزاری، هوش مصنوعی و یادگیری ماشین، تحقیقات علمی، مقالات، آموزش‌ها، ابزارها و منابع دانلود را در یک مرکز واحد و قابل جست‌وجو منتشر می‌کند.', href: '/about' },
  { id: 'access', q: 'چرا برای دیدن ادامه‌ی برخی مطالب باید وارد شوم؟', a: 'صفحه‌های عمومی و پیش‌نمایش مطالب برای همه آزاد است. مطالعه‌ی کامل مقالات و تحقیقات، دانلود فایل‌ها، بوکمارک، تاریخچه‌ی مطالعه و پیشنهادهای شخصی‌سازی‌شده نیازمند حساب کاربری رایگان است.', href: '/register' },
  { id: 'reco', q: 'سیستم پیشنهاد محتوا چگونه کار می‌کند؟', a: 'موتور پیشنهاد کاوش ترکیبی (Hybrid) است: محبوبیت برای کاربران تازه (حل مسئله‌ی Cold Start)، شباهت محتوایی با TF-IDF روی عنوان، دسته، برچسب و متن، فیلترینگ مشارکتی بر پایه هم‌رخدادی بوکمارک و لایک، و امتیاز تازگی. وزن هر بخش از پنل مدیریت قابل تنظیم است.', href: '/dashboard/recommended' },
  { id: 'search', q: 'جست‌وجوی سایت چه امکاناتی دارد؟', a: 'جست‌وجوی داخلی کاوش روی مقالات، تحقیقات، پروژه‌ها، برنامه‌ها و آموزش‌ها کار می‌کند، از رتبه‌بندی BM25 استفاده می‌کند، غلط‌های تایپی را با شباهت سه‌نویسه‌ای تحمل می‌کند و پیشنهاد خودکار، فیلتر بر اساس نوع، دسته و برچسب، و مرتب‌سازی دارد.', href: '/search' },
  { id: 'ai', q: 'دستیار هوشمند چگونه پاسخ می‌دهد؟', a: 'دستیار از معماری RAG استفاده می‌کند: پرسش شما ابتدا در پایگاه دانش سایت جست‌وجو می‌شود، سپس پاسخ فقط بر اساس متن همان اسناد ساخته می‌شود و منابع نمایش داده می‌شوند. اگر اطلاعات کافی نباشد، دستیار صریح می‌گوید که نمی‌داند.', href: '/assistant' },
  { id: 'downloads', q: 'دانلود فایل‌ها چه شرایطی دارد؟', a: 'فایل‌ها در مرکز دانلود دسته‌بندی شده‌اند. دانلود برای کاربران واردشده فعال است، هر دانلود ثبت و در تحلیل‌ها لحاظ می‌شود و به بهبود پیشنهادها کمک می‌کند.', href: '/downloads' },
];
