import { route, ok } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { recommendForUser, similarTo, trending } from '@/lib/recommend';

export const GET = route(async (req) => {
  const sp = new URL(req.url).searchParams;
  const user = await getCurrentUser();
  const limit = Math.min(24, Number(sp.get('limit') || 8));
  const types = sp.get('type')?.split(',');
  const mode = sp.get('mode') || 'personal';

  if (mode === 'similar' && sp.get('contentId')) return ok(await similarTo(sp.get('contentId')!, limit, types));
  if (mode === 'trending') return ok(await trending(limit, types));
  return ok(await recommendForUser({ userId: user?.id, limit, types }));
});
