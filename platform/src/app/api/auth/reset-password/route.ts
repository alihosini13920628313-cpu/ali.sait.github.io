import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { resetSchema } from '@/lib/validation';
import { hashPassword, sha256 } from '@/lib/crypto';
import { revokeAllSessions } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';

export const POST = route(async (req) => {
  await enforceRateLimit('reset', 6, 3600);
  const { token, password } = resetSchema.parse(await req.json());
  const record = await prisma.verificationToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.type !== 'PASSWORD_RESET' || record.usedAt || record.expiresAt < new Date()) {
    return fail('لینک بازیابی نامعتبر یا منقضی شده است', 400);
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  await revokeAllSessions(record.userId); // invalidate every device
  await audit('auth.password_reset', { actorId: record.userId });
  return ok({ message: 'رمز عبور با موفقیت تغییر کرد. اکنون وارد شوید.' });
});
