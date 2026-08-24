import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireUser } from '@/lib/auth';
import { profileSchema } from '@/lib/validation';

export const PUT = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  const data = profileSchema.parse(await req.json());
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { name: data.name, bio: data.bio || null, locale: data.locale, theme: data.theme },
    select: { id: true, name: true, bio: true },
  });
  return ok(updated);
});
