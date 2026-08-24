'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/AuthForms';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/client';

function Verify() {
  const token = useSearchParams().get('token');
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!token) { setState('error'); setMsg('توکن تأیید یافت نشد.'); return; }
    api<{ message: string }>('/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then((r) => { setState('ok'); setMsg(r.message); })
      .catch((e) => { setState('error'); setMsg(e.message); });
  }, [token]);

  return (
    <AuthShell title="تأیید ایمیل" subtitle="در حال بررسی لینک تأیید…">
      <div className="space-y-4 text-center">
        {state === 'loading' && <div className="skeleton mx-auto h-12 w-12 rounded-full" />}
        {state !== 'loading' && (
          <span className={`mx-auto grid h-12 w-12 place-items-center rounded-full ${state === 'ok' ? 'bg-success/12 text-success' : 'bg-danger/12 text-danger'}`}>
            <Icon name={state === 'ok' ? 'check' : 'warn'} size={22} />
          </span>
        )}
        <p className="text-[13px] leading-7 text-muted">{msg || 'لطفاً صبر کنید…'}</p>
        <Link href={state === 'ok' ? '/dashboard' : '/login'} className="btn-primary w-full">
          {state === 'ok' ? 'رفتن به پنل کاربری' : 'بازگشت به ورود'}
        </Link>
      </div>
    </AuthShell>
  );
}

export default function Page() {
  return <Suspense><Verify /></Suspense>;
}
