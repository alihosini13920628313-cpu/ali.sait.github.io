import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, getCurrentUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/ratelimit';
import { assistantSchema } from '@/lib/validation';
import { answer, getAISettings } from '@/lib/rag';
import { audit } from '@/lib/audit';

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await getCurrentUser();
  await enforceRateLimit(user ? `ai-user:${user.id}` : 'ai-anon', user ? 40 : 8, 600, user?.id);

  const { message, conversationId } = assistantSchema.parse(await req.json());
  const settings = await getAISettings();

  let convo = conversationId
    ? await prisma.aIConversation.findFirst({ where: { id: conversationId, userId: user?.id ?? null }, include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } } })
    : null;
  if (!convo) {
    convo = await prisma.aIConversation.create({
      data: { userId: user?.id ?? null, title: message.slice(0, 60) },
      include: { messages: true },
    });
  }

  await prisma.aIMessage.create({ data: { conversationId: convo.id, role: 'user', content: message } });

  const history = convo.messages.map((m) => ({ role: m.role, content: m.content }));
  const result = await answer(message, { topK: settings.topK, history });

  const saved = await prisma.aIMessage.create({
    data: {
      conversationId: convo.id, role: 'assistant', content: result.answer,
      sources: JSON.stringify(result.sources.map((s) => ({ title: s.title, href: s.href, score: s.score }))),
      latencyMs: result.latencyMs,
    },
  });
  await prisma.aIConversation.update({ where: { id: convo.id }, data: { updatedAt: new Date() } });
  await prisma.analyticsEvent.create({ data: { name: 'ai_query', userId: user?.id ?? null, meta: JSON.stringify({ grounded: result.grounded, sources: result.sources.length }) } }).catch(() => {});
  if (user) await audit('ai.query', { actorId: user.id, meta: { grounded: result.grounded } });

  return ok({
    conversationId: convo.id,
    messageId: saved.id,
    answer: result.answer,
    sources: result.sources.map((s) => ({ title: s.title, href: s.href, score: s.score })),
    grounded: result.grounded,
    latencyMs: result.latencyMs,
    assistantName: settings.assistantName,
  });
});

export const GET = route(async (req) => {
  const user = await getCurrentUser();
  const id = new URL(req.url).searchParams.get('conversationId');
  const settings = await getAISettings();
  if (!id) {
    const list = user
      ? await prisma.aIConversation.findMany({ where: { userId: user.id }, orderBy: { updatedAt: 'desc' }, take: 20, select: { id: true, title: true, updatedAt: true } })
      : [];
    return ok({ conversations: list, assistantName: settings.assistantName });
  }
  const convo = await prisma.aIConversation.findFirst({
    where: { id, userId: user?.id ?? null },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });
  return ok({ conversation: convo, assistantName: settings.assistantName });
});
