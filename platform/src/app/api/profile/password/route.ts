import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { assertCsrf, requireUser, revokeAllSessions, createSession } from '@/lib/auth';
import { passwordChangeSchema } from '@/lib/validation';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { enforceRateLimit } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';

export const PUT = route(async (req) => {
  await assertCsrf(req);
  const user = await requireUser();
  await enforceRateLimit(`pwchange:${user.id}`, 5, 3600, user.id);
  const { currentPassword, newPassword } = passwordChangeSchema.parse(await req.json());

  const record = await prisma.user.findUnique({ where: { id: user.id } });
  if (!record || !(await verifyPassword(currentPassword, record.passwordHash))) return fail('رمز فعلی نادرست است', 401);

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } });
  await revokeAllSessions(user.id);
  await createSession(user.id); // keep the current device signed in
  await audit('auth.password_change', { actorId: user.id });
  return ok({ changed: true });
});
