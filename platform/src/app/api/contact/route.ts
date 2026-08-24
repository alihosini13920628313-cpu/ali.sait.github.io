import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { contactSchema } from '@/lib/validation';
import { enforceRateLimit, clientIpHash } from '@/lib/ratelimit';

export const POST = route(async (req) => {
  await enforceRateLimit('contact', 3, 3600);
  const input = contactSchema.parse(await req.json());
  await prisma.contactMessage.create({
    data: { name: input.name, email: input.email, subject: input.subject, message: input.message, ipHash: await clientIpHash() },
  });
  return ok({ message: 'پیام شما ثبت شد. در اولین فرصت پاسخ داده می‌شود.' });
});
