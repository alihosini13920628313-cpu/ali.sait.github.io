import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { registerSchema } from '@/lib/validation';
import { hashPassword, randomToken, sha256 } from '@/lib/crypto';
import { createSession } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';

export const POST = route(async (req) => {
  await enforceRateLimit('register', 5, 3600);
  const input = registerSchema.parse(await req.json());

  const exists = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
  });
  if (exists) return fail(exists.email === input.email ? 'این ایمیل قبلاً ثبت شده است' : 'این نام کاربری گرفته شده است', 409);

  const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
  const user = await prisma.user.create({
    data: {
      email: input.email, username: input.username, name: input.name,
      passwordHash: await hashPassword(input.password),
      roles: userRole ? { create: { roleId: userRole.id } } : undefined,
    },
  });

  // Email verification token (delivery is pluggable — see docs/EMAIL.md)
  const raw = randomToken(24);
  await prisma.verificationToken.create({
    data: { userId: user.id, tokenHash: sha256(raw), type: 'EMAIL_VERIFY', expiresAt: new Date(Date.now() + 864e5) },
  });

  await prisma.notification.create({
    data: { userId: user.id, type: 'SYSTEM', title: 'به کاوش خوش آمدید 🎉', body: 'موضوعات مورد علاقه‌تان را انتخاب کنید تا پیشنهادها دقیق‌تر شوند.', href: '/dashboard/interests' },
  });

  await createSession(user.id);
  await audit('auth.register', { actorId: user.id, entity: 'user', entityId: user.id });

  return ok({
    user: { id: user.id, name: user.name, email: user.email },
    verifyUrl: process.env.NODE_ENV === 'production' ? undefined : `/verify-email?token=${raw}`,
  });
});
