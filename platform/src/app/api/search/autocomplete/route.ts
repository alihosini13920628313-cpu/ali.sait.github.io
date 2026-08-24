import { route, ok } from '@/lib/api';
import { autocomplete } from '@/lib/search';
import { enforceRateLimit } from '@/lib/ratelimit';

export const GET = route(async (req) => {
  await enforceRateLimit('autocomplete', 240, 60);
  const q = new URL(req.url).searchParams.get('q') || '';
  return ok(await autocomplete(q));
});
