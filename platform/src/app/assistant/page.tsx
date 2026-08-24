import { PageHeader } from '@/components/content/PageHeader';
import { AssistantChat } from '@/components/assistant/AssistantChat';
import { getAISettings, reindexKnowledgeBase } from '@/lib/rag';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

export const metadata = {
  title: 'دستیار هوشمند',
  description: 'دستیار هوش مصنوعی کاوش با معماری RAG — پاسخ‌های مستند بر پایه‌ی محتوای واقعی سایت.',
  alternates: { canonical: '/assistant' },
};
export const dynamic = 'force-dynamic';

export default async function Page() {
  const [settings, user, chunks] = await Promise.all([getAISettings(), getCurrentUser(), prisma.knowledgeChunk.count()]);
  // Build the knowledge base on first use so the assistant is never empty.
  if (chunks === 0) await reindexKnowledgeBase();

  return (
    <>
      <PageHeader
        eyebrow="AI Assistant · RAG" title={`${settings.assistantName} — دستیار هوشمند کاوش`} icon="sparkles"
        description="پرسش‌تان را بپرسید؛ دستیار در مقالات، تحقیقات، پروژه‌ها و مستندات جست‌وجو می‌کند و پاسخ را با ذکر منبع می‌سازد."
      />
      <div className="container-page section-tight">
        <AssistantChat assistantName={settings.assistantName} isAuthed={!!user} />
      </div>
    </>
  );
}
