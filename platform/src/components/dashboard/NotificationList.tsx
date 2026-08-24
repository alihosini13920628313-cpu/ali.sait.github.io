'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/client';
import { timeAgo } from '@/lib/format';

const ICONS: Record<string, string> = {
  NEW_ARTICLE: 'book', NEW_RESEARCH: 'flask', NEW_PROJECT: 'layers',
  RECOMMENDATION: 'sparkles', SYSTEM: 'info', AI: 'sparkles',
};

export function NotificationList({ items }: { items: any[] }) {
  const [list, setList] = useState(items);
  const router = useRouter();

  const markAll = async () => {
    await api('/api/notifications', { method: 'POST' }).catch(() => {});
    setList((l) => l.map((n) => ({ ...n, readAt: new Date().toISOString() })));
    router.refresh();
  };

  if (!list.length) {
    return (
      <div className="empty-state">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-line/50 text-subtle"><Icon name="bell" size={22} /></span>
        <p className="font-semibold">اعلانی ندارید</p>
        <p className="text-[13px] text-muted">وقتی محتوای جدیدی منتشر شود، اینجا خبردار می‌شوید.</p>
      </div>
    );
  }

  return (
    <div>
      {list.some((n) => !n.readAt) && (
        <button onClick={markAll} className="btn-secondary btn-sm mb-4"><Icon name="check" size={13} />علامت‌گذاری همه به‌عنوان خوانده‌شده</button>
      )}
      <ul className="space-y-2.5">
        {list.map((n) => (
          <li key={n.id}>
            <Link href={n.href || '#'} className={`card card-hover flex items-start gap-3.5 p-4 ${!n.readAt ? 'border-brand-500/40 bg-brand-500/4' : ''}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-brand-600">
                <Icon name={ICONS[n.type] ?? 'info'} size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold">{n.title}</p>
                {n.body && <p className="mt-0.5 text-[12.5px] leading-6 text-muted">{n.body}</p>}
                <p className="mt-1 text-[11px] text-subtle">{timeAgo(n.createdAt)}</p>
              </div>
              {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
