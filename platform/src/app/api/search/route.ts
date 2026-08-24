import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { search } from '@/lib/search';
import { getCurrentUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { normalizeText } from '@/lib/text';

export const GET = route(async (req) => {
  await enforceRateLimit('search', 90, 60);
  const sp = new URL(req.url).searchParams;
  const q = (sp.get('q') || '').slice(0, 200);
  const result = await search({
    q,
    types: sp.get('type') ? sp.get('type')!.split(',') : undefined,
    category: sp.get('category') || undefined,
    tag: sp.get('tag') || undefined,
    sort: (sp.get('sort') as any) || 'relevance',
    page: Number(sp.get('page') || 1),
    size: Number(sp.get('size') || 10),
  });

  if (q.trim().length > 1) {
    const user = await getCurrentUser();
    // Search analytics — query text only, never raw IPs
    await prisma.searchQuery.create({
      data: { query: q, normalized: normalizeText(q), results: result.total, userId: user?.id ?? null },
    }).catch(() => {});
  }
  return ok(result);
});
