import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { forgotSchema } from '@/lib/validation';
import { randomToken, sha256 } from '@/lib/crypto';
import { enforceRateLimit } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';

export const POST = route(async (req) => {
  await enforceRateLimit('forgot', 4, 3600);
  const { email } = forgotSchema.parse(await req.json());
  const user = await prisma.user.findUnique({ where: { email } });

  let devToken: string | undefined;
  if (user) {
    const raw = randomToken(24);
    await prisma.verificationToken.create({
      data: { userId: user.id, tokenHash: sha256(raw), type: 'PASSWORD_RESET', expiresAt: new Date(Date.now() + 36e5) },
    });
    await audit('auth.password_reset_request', { actorId: user.id });
    if (process.env.NODE_ENV !== 'production') devToken = raw;
    // TODO(prod): send email via provider — see docs/EMAIL.md
  }
  // Always identical response → prevents account enumeration
  return ok({ message: 'اگر این ایمیل در سامانه ثبت شده باشد، لینک بازیابی ارسال می‌شود.', devToken });
});
