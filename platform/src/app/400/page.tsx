import { ErrorPage } from '@/components/layout/ErrorPage';

export const metadata = { title: 'درخواست نامعتبر', robots: { index: false } };

export default function Page() {
  return <ErrorPage code="400" icon="warn" title="درخواست نامعتبر" message="اطلاعات ارسالی معتبر نبود. لطفاً ورودی‌ها را بررسی کرده و دوباره تلاش کنید." />;
}
