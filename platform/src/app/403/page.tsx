import { ErrorPage } from '@/components/layout/ErrorPage';

export const metadata = { title: 'دسترسی ممنوع', robots: { index: false } };

export default function Page() {
  return <ErrorPage code="403" icon="shield" title="دسترسی ممنوع" message="شما مجوز لازم برای دیدن این صفحه را ندارید. اگر فکر می‌کنید اشتباهی رخ داده، با مدیر تماس بگیرید." />;
}
