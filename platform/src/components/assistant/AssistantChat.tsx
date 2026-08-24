'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/client';

type Msg = { role: 'user' | 'assistant'; content: string; sources?: { title: string; href: string | null; score: number }[]; latencyMs?: number };

const SUGGESTIONS = [
  'معماری RAG چطور در محیط تولید پیاده‌سازی می‌شود؟',
  'موتور پیشنهاد این سایت چگونه کار می‌کند؟',
  'برای شروع یادگیری سیستم‌های پیشنهاددهنده چه مسیری پیشنهاد می‌کنی؟',
  'چه پژوهش‌هایی درباره‌ی امنیت مدل‌های یادگیری عمیق منتشر شده؟',
  'تفاوت جست‌وجوی واژگانی و معنایی چیست؟',
];

export function AssistantChat({ assistantName, isAuthed }: { assistantName: string; isAuthed: boolean }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [convoId, setConvoId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setError('');
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setInput('');
    setBusy(true);
    try {
      const r = await api<{ conversationId: string; answer: string; sources: any[]; latencyMs: number }>('/api/assistant', {
        method: 'POST', body: JSON.stringify({ message, conversationId: convoId }),
      });
      setConvoId(r.conversationId);
      setMessages((m) => [...m, { role: 'assistant', content: r.answer, sources: r.sources, latencyMs: r.latencyMs }]);
    } catch (e: any) {
      setError(e.status === 429 ? 'تعداد پرسش‌های شما زیاد بوده است. کمی بعد دوباره تلاش کنید.' : e.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="card flex h-[70vh] min-h-[520px] flex-col overflow-hidden">
        {/* header */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span className="relative grid h-9 w-9 place-items-center rounded-full text-white"
            style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
            <Icon name="sparkles" size={17} />
            <span className="absolute -end-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-surface" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-bold">{assistantName}</p>
            <p className="text-[11px] text-subtle">متصل به پایگاه دانش کاوش · پاسخ‌ها فقط بر پایه‌ی محتوای سایت</p>
          </div>
          {messages.length > 0 && (
            <button onClick={() => { setMessages([]); setConvoId(null); }} className="btn-ghost btn-sm">
              <Icon name="refresh" size={13} />گفتگوی جدید
            </button>
          )}
        </div>

        {/* messages */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-500/10 text-brand-600"><Icon name="sparkles" size={26} /></span>
              <div>
                <p className="font-bold">سلام! من {assistantName} هستم.</p>
                <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-7 text-muted">
                  درباره‌ی مقالات، تحقیقات، پروژه‌ها و ابزارهای منتشرشده در کاوش از من بپرسید. پاسخ‌ها را از محتوای واقعی سایت می‌سازم و منابع را نشان می‌دهم.
                </p>
              </div>
              <div className="grid w-full max-w-lg gap-2">
                {SUGGESTIONS.slice(0, 4).map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-sm border border-line px-3.5 py-2.5 text-start text-[12.5px] text-muted transition-colors hover:border-brand-400 hover:text-fg">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''} animate-fade-up`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                m.role === 'user' ? 'bg-line text-muted' : 'text-white'}`}
                style={m.role === 'assistant' ? { backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' } : undefined}>
                {m.role === 'user' ? <Icon name="user" size={14} /> : <Icon name="sparkles" size={14} />}
              </span>
              <div className={`min-w-0 max-w-[85%] ${m.role === 'user' ? 'text-end' : ''}`}>
                <div className={`inline-block rounded-md px-4 py-3 text-[13.5px] leading-8 ${
                  m.role === 'user' ? 'bg-brand-500/12 text-fg' : 'border border-line bg-elevated'}`}>
                  <p className="whitespace-pre-wrap text-start">{m.content}</p>
                </div>
                {!!m.sources?.length && (
                  <div className="mt-2.5 space-y-1.5 text-start">
                    <p className="text-[11px] font-semibold text-subtle">منابع استفاده‌شده:</p>
                    {m.sources.map((s, j) => (
                      s.href ? (
                        <Link key={j} href={s.href} className="flex items-center gap-2 rounded-xs border border-line px-2.5 py-1.5 text-[11.5px] text-muted hover:border-brand-400 hover:text-brand-600">
                          <Icon name="file" size={12} className="shrink-0" />
                          <span className="min-w-0 flex-1 truncate">{s.title}</span>
                          <span className="shrink-0 tabular text-subtle">{Math.round(s.score * 100)}٪</span>
                        </Link>
                      ) : (
                        <span key={j} className="flex items-center gap-2 rounded-xs border border-line px-2.5 py-1.5 text-[11.5px] text-muted">{s.title}</span>
                      )
                    ))}
                  </div>
                )}
                {m.latencyMs !== undefined && (
                  <p className="mt-1.5 text-start text-[10px] text-subtle tabular">پاسخ در {m.latencyMs.toLocaleString('fa-IR')} میلی‌ثانیه</p>
                )}
              </div>
            </div>
          ))}

          {busy && (
            <div className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white"
                style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}><Icon name="sparkles" size={14} /></span>
              <div className="flex items-center gap-1.5 rounded-md border border-line bg-elevated px-4 py-3.5">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && <p className="border-t border-danger/30 bg-danger/8 px-4 py-2 text-[12px] text-danger">{error}</p>}

        {/* composer */}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-line p-3">
          <div className="relative">
            <input value={input} onChange={(e) => setInput(e.target.value)} disabled={busy}
              placeholder={`از ${assistantName} بپرسید…`} aria-label="پیام شما" className="input pe-12" />
            <button type="submit" disabled={busy || !input.trim()} className="btn-primary btn-sm absolute end-1.5 top-1/2 -translate-y-1/2 !px-2.5" aria-label="ارسال">
              <Icon name="send" size={15} />
            </button>
          </div>
          {!isAuthed && <p className="hint mt-2">به‌عنوان مهمان محدودیت پرسش دارید. برای گفتگوی نامحدود <Link href="/register" className="link">ثبت‌نام کنید</Link>.</p>}
        </form>
      </div>

      <aside className="space-y-5">
        <div className="card p-4">
          <p className="mb-2.5 flex items-center gap-2 text-[13px] font-bold"><Icon name="info" size={15} className="text-brand-600" />چطور کار می‌کند؟</p>
          <ol className="space-y-2 text-[12px] leading-6 text-muted">
            {['پرسش شما تحلیل و نرمال‌سازی می‌شود', 'پایگاه دانش سایت جست‌وجو می‌شود (TF-IDF + BM25)', 'مرتبط‌ترین قطعه‌های محتوا انتخاب می‌شوند', 'پاسخ فقط از همان متن‌ها ساخته می‌شود', 'منابع به شما نمایش داده می‌شود'].map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-500/12 text-[9px] font-bold text-brand-600 tabular">{(i + 1).toLocaleString('fa-IR')}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>

        <div className="card p-4">
          <p className="mb-2.5 text-[13px] font-bold">پرسش‌های پیشنهادی</p>
          <div className="space-y-1.5">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)} disabled={busy}
                className="w-full rounded-xs px-2.5 py-2 text-start text-[12px] text-muted transition-colors hover:bg-line/40 hover:text-fg">
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-md border border-warning/40 bg-warning/8 p-3.5 text-[11.5px] leading-6 text-muted">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-warning"><Icon name="shield" size={13} />بدون توهم</p>
          اگر پاسخ در محتوای سایت نباشد، دستیار صریح می‌گوید که نمی‌داند و اطلاعات ساختگی تولید نمی‌کند.
        </div>
      </aside>
    </div>
  );
}
