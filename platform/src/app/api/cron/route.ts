import { route, ok } from '@/lib/api';
import { runPublishScheduler } from '@/lib/content';
import { recomputeScores } from '@/lib/recommend';
import { reindexKnowledgeBase } from '@/lib/rag';
import { invalidateIndex } from '@/lib/search';
import { prisma } from '@/lib/db';

/**
 * Scheduled maintenance endpoint. Protect with a shared secret header in production:
 *   curl -H "x-cron-secret: $CRON_SECRET" https://site/api/cron
 */
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('x-cron-secret') !== secret) return new Response('Unauthorized', { status: 401 });

  const published = await runPublishScheduler();
  const scores = await recomputeScores();
  const kb = await reindexKnowledgeBase();
  invalidateIndex();

  // Privacy retention: drop analytics events older than 180 days
  const purged = await prisma.analyticsEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 180 * 864e5) } } });
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.rateLimit.deleteMany({ where: { windowEnd: { lt: new Date() } } });

  return ok({ published, scores, knowledgeBase: kb, purgedEvents: purged.count });
});
