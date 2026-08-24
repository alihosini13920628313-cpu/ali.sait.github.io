import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { loginSchema } from '@/lib/validation';
import { verifyPassword } from '@/lib/crypto';
import { clearFailedLogins, createSession, registerFailedLogin } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';

export const POST = route(async (req) => {
  await enforceRateLimit('login-ip', 12, 900);
  const input = loginSchema.parse(await req.json());
  await enforceRateLimit(`login-acct:${input.email}`, 6, 900, input.email);

  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const valid = user ? await verifyPassword(input.password, user.passwordHash) : false;

  if (!user || !valid) {
    if (user) await registerFailedLogin(input.email);
    await audit('auth.login_failed', { meta: { email: input.email } });
    return fail('ایمیل یا رمز عبور نادرست است', 401); // identical message → no user enumeration
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return fail(`حساب موقتاً قفل شده است. ${mins} دقیقه دیگر تلاش کنید.`, 423);
  }
  if (!user.isActive) return fail('این حساب غیرفعال شده است', 403);

  await clearFailedLogins(user.id);
  await createSession(user.id);
  await audit('auth.login', { actorId: user.id });
  return ok({ user: { id: user.id, name: user.name, email: user.email } });
});
