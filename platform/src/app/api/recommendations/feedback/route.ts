import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireUser } from '@/lib/auth';
import { z } from 'zod';

const schema = z.object({ contentId: z.string(), relevant: z.boolean(), strategy: z.string().optional() });

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  const input = schema.parse(await req.json());
  await prisma.recommendationFeedback.upsert({
    where: { userId_contentId: { userId: user.id, contentId: input.contentId } },
    create: { userId: user.id, ...input },
    update: { relevant: input.relevant, strategy: input.strategy },
  });
  return ok({ recorded: true });
});
