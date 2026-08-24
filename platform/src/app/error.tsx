'use client';
import { useEffect } from 'react';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { Icon } from '@/components/ui/Icon';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('[boundary]', error); }, [error]);
  return (
    <ErrorPage code="۵۰۰" icon="warn" title="خطای غیرمنتظره"
      message="مشکلی در سمت سرور رخ داد. تیم فنی از طریق لاگ‌ها مطلع می‌شود. می‌توانید دوباره تلاش کنید."
      actions={<>
        <button onClick={reset} className="btn-primary"><Icon name="refresh" size={16} />تلاش مجدد</button>
        <a href="/" className="btn-secondary">بازگشت به خانه</a>
      </>} />
  );
}
