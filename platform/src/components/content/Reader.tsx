'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/client';
import type { TocItem } from '@/lib/markdown';

/* ── Tracks a view once, then reports reading progress + time on page ── */
export function ReadingTracker({ contentId }: { contentId: string }) {
  const seconds = useRef(0);
  const maxProgress = useRef(0);

  useEffect(() => {
    let visitorId = localStorage.getItem('kavosh-visitor');
    if (!visitorId) { visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('kavosh-visitor', visitorId); }
    const device = window.innerWidth < 640 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop';

    api('/api/engage/view', { method: 'POST', body: JSON.stringify({ contentId, visitorId, device }) }).catch(() => {});
    api('/api/analytics/track', { method: 'POST', body: JSON.stringify({ name: 'page_view', path: location.pathname, visitorId, device }) }).catch(() => {});

    const tick = setInterval(() => { if (document.visibilityState === 'visible') seconds.current += 5; }, 5000);
    const onScroll = () => {
      const h = document.documentElement;
      const p = h.scrollHeight <= h.clientHeight ? 1 : h.scrollTop / (h.scrollHeight - h.clientHeight);
      maxProgress.current = Math.max(maxProgress.current, Math.min(1, p));
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const flush = () => {
      if (seconds.current < 5) return;
      const payload = JSON.stringify({ contentId, progress: maxProgress.current, seconds: seconds.current });
      api('/api/engage/progress', { method: 'POST', body: payload, keepalive: true } as RequestInit).catch(() => {});
    };
    const interval = setInterval(flush, 30000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    window.addEventListener('pagehide', flush);

    return () => {
      clearInterval(tick); clearInterval(interval);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [contentId]);

  return null;
}

/* ── Slim progress bar pinned under the navbar ── */
export function ReadingProgressBar() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      setP(h.scrollHeight <= h.clientHeight ? 0 : (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="fixed inset-x-0 top-16 z-40 h-0.5 bg-transparent" role="progressbar" aria-label="پیشرفت مطالعه" aria-valuenow={Math.round(p)}>
      <div className="h-full transition-[width] duration-150" style={{ width: `${p}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-500)), rgb(var(--accent)))' }} />
    </div>
  );
}

/* ── Table of contents with scroll spy ── */
export function TableOfContents({ toc }: { toc: TocItem[] }) {
  const [active, setActive] = useState<string>('');
  useEffect(() => {
    if (!toc.length) return;
    const obs = new IntersectionObserver(
      (entries) => { const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (vis) setActive(vis.target.id); },
      { rootMargin: '-90px 0px -70% 0px' },
    );
    toc.forEach((t) => { const el = document.getElementById(t.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [toc]);

  if (!toc.length) return null;
  return (
    <nav aria-label="فهرست مطالب" className="text-[13px]">
      <p className="mb-3 flex items-center gap-2 font-bold"><Icon name="list" size={15} className="text-brand-600" />فهرست مطالب</p>
      <ul className="space-y-1 border-s border-line ps-3">
        {toc.map((t) => (
          <li key={t.id} style={{ paddingInlineStart: (t.level - 1) * 10 }}>
            <a href={`#${t.id}`}
              className={`block rounded-xs py-1 leading-6 transition-colors ${active === t.id ? 'font-semibold text-brand-600' : 'text-muted hover:text-fg'}`}>
              {t.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ── Font size / width controls for long-form reading ── */
export function ReaderControls() {
  const [size, setSize] = useState(100);
  useEffect(() => {
    const saved = Number(localStorage.getItem('kavosh-font') || 100);
    setSize(saved);
    document.documentElement.style.setProperty('--reader-scale', String(saved / 100));
  }, []);
  const set = (v: number) => {
    const clamped = Math.min(140, Math.max(85, v));
    setSize(clamped);
    localStorage.setItem('kavosh-font', String(clamped));
    document.documentElement.style.setProperty('--reader-scale', String(clamped / 100));
  };
  return (
    <div className="flex items-center gap-1 rounded-sm border border-line p-1" role="group" aria-label="اندازه متن">
      <button onClick={() => set(size - 10)} className="icon-btn h-7 w-7 text-xs" aria-label="کوچک‌تر">A−</button>
      <span className="w-10 text-center text-[11px] tabular text-muted">{size}٪</span>
      <button onClick={() => set(size + 10)} className="icon-btn h-7 w-7 text-xs" aria-label="بزرگ‌تر">A+</button>
    </div>
  );
}

/* ── Engagement toolbar ── */
export function EngagementBar({
  contentId, initialBookmarked, initialLiked, likeCount, isAuthed, title,
}: { contentId: string; initialBookmarked: boolean; initialLiked: boolean; likeCount: number; isAuthed: boolean; title: string }) {
  const [bm, setBm] = useState(initialBookmarked);
  const [liked, setLiked] = useState(initialLiked);
  const [likes, setLikes] = useState(likeCount);
  const [busy, setBusy] = useState(false);
  const { push } = useToast();

  const guard = () => {
    if (!isAuthed) { push({ kind: 'info', title: 'برای این کار وارد شوید', body: 'ذخیره و پسندیدن مطالب نیازمند حساب کاربری است.' }); return false; }
    return true;
  };

  const toggleBookmark = async () => {
    if (!guard() || busy) return;
    setBusy(true);
    try {
      const r = await api<{ bookmarked: boolean }>('/api/engage/bookmark', { method: 'POST', body: JSON.stringify({ contentId }) });
      setBm(r.bookmarked);
      push({ kind: 'success', title: r.bookmarked ? 'به ذخیره‌شده‌ها اضافه شد' : 'از ذخیره‌شده‌ها حذف شد' });
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  const toggleLike = async () => {
    if (!guard() || busy) return;
    setBusy(true);
    try {
      const r = await api<{ liked: boolean }>('/api/engage/like', { method: 'POST', body: JSON.stringify({ contentId }) });
      setLiked(r.liked); setLikes((n) => n + (r.liked ? 1 : -1));
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); push({ kind: 'success', title: 'لینک کپی شد' }); }
    } catch { /* user cancelled */ }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button onClick={toggleBookmark} disabled={busy} aria-pressed={bm}
        className={`btn-sm ${bm ? 'btn-primary' : 'btn-secondary'}`}>
        <Icon name="bookmark" size={14} />{bm ? 'ذخیره شد' : 'ذخیره'}
      </button>
      <button onClick={toggleLike} disabled={busy} aria-pressed={liked}
        className={`btn-sm ${liked ? 'btn-primary' : 'btn-secondary'}`}>
        <Icon name="heart" size={14} />{likes.toLocaleString('fa-IR')}
      </button>
      <button onClick={share} className="btn-secondary btn-sm"><Icon name="copy" size={14} />اشتراک‌گذاری</button>
    </div>
  );
}

/* ── Gate shown when content requires an account ── */
export function ContentGate() {
  return (
    <div className="relative -mt-28">
      <div className="pointer-events-none h-28 bg-gradient-to-t from-bg to-transparent" />
      <div className="card relative overflow-hidden p-7 text-center">
        <div className="absolute inset-0 aurora" aria-hidden />
        <div className="relative">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-500/12 text-brand-600"><Icon name="lock" size={22} /></span>
          <h2 className="mt-4 text-lg font-extrabold">ادامه‌ی این مطلب برای اعضای کاوش</h2>
          <p className="mx-auto mt-2.5 max-w-md text-[13.5px] leading-7 text-muted">
            برای مطالعه‌ی کامل، دانلود فایل‌ها، ذخیره‌سازی، تاریخچه‌ی مطالعه و دریافت پیشنهادهای شخصی‌سازی‌شده، وارد شوید یا حساب رایگان بسازید.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link href="/register" className="btn-primary">ساخت حساب رایگان</Link>
            <Link href="/login" className="btn-secondary">ورود به حساب</Link>
          </div>
          <ul className="mx-auto mt-6 grid max-w-md gap-2 text-start text-[12px] text-muted sm:grid-cols-2">
            {['مطالعه‌ی کامل مقالات و تحقیقات', 'دانلود فایل‌ها و مجموعه‌داده‌ها', 'بوکمارک و تاریخچه‌ی مطالعه', 'پیشنهاد محتوای شخصی‌سازی‌شده'].map((f) => (
              <li key={f} className="flex items-center gap-1.5"><Icon name="check" size={13} className="shrink-0 text-success" />{f}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ── Recommendation feedback widget ── */
export function RecoFeedback({ contentId, strategy }: { contentId: string; strategy?: string }) {
  const [done, setDone] = useState<boolean | null>(null);
  const send = async (relevant: boolean) => {
    setDone(relevant);
    await api('/api/recommendations/feedback', { method: 'POST', body: JSON.stringify({ contentId, relevant, strategy }) }).catch(() => {});
  };
  if (done !== null) return <p className="text-[11px] text-success">سپاس! بازخورد شما ثبت شد.</p>;
  return (
    <div className="flex items-center gap-2 text-[11px] text-subtle">
      <span>این پیشنهاد مفید بود؟</span>
      <button onClick={() => send(true)} className="chip !px-2 !py-0.5">بله</button>
      <button onClick={() => send(false)} className="chip !px-2 !py-0.5">خیر</button>
    </div>
  );
}
