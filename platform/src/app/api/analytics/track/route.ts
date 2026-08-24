import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { z } from 'zod';

const schema = z.object({
  name: z.enum(['page_view', 'search', 'download', 'ai_query', 'bookmark', 'share', 'outbound']),
  path: z.string().max(200).optional(),
  visitorId: z.string().max(64).optional(),
  device: z.enum(['desktop', 'mobile', 'tablet']).optional(),
  meta: z.record(z.string(), z.any()).optional(),
});

/** Privacy-friendly analytics: no cookies for anonymous users, no raw IP, no cross-site identifiers. */
export const POST = route(async (req) => {
  await enforceRateLimit('track', 300, 60);
  const input = schema.parse(await req.json());
  const user = await getCurrentUser();
  await prisma.analyticsEvent.create({
    data: {
      name: input.name, path: input.path, device: input.device,
      visitorId: user ? null : input.visitorId, userId: user?.id ?? null,
      meta: JSON.stringify(input.meta ?? {}),
    },
  });
  return ok({ tracked: true });
});
