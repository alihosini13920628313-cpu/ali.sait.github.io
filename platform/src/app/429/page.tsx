import { ErrorPage } from '@/components/layout/ErrorPage';

export const metadata = { title: 'درخواست بیش از حد', robots: { index: false } };

export default function Page() {
  return <ErrorPage code="429" icon="clock" title="درخواست بیش از حد" message="تعداد درخواست‌های شما از حد مجاز گذشته است. کمی صبر کنید و دوباره تلاش کنید." />;
}
