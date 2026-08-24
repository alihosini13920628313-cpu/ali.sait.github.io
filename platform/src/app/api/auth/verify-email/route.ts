import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { sha256 } from '@/lib/crypto';
import { z } from 'zod';

export const POST = route(async (req) => {
  const { token } = z.object({ token: z.string().min(10) }).parse(await req.json());
  const record = await prisma.verificationToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.type !== 'EMAIL_VERIFY' || record.usedAt || record.expiresAt < new Date()) {
    return fail('لینک تأیید نامعتبر یا منقضی شده است', 400);
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: new Date() } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  return ok({ message: 'ایمیل شما با موفقیت تأیید شد.' });
});
