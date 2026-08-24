import { ErrorPage } from '@/components/layout/ErrorPage';

export const metadata = { title: 'حالت آفلاین', robots: { index: false } };

export default function Page() {
  return <ErrorPage code="آفلاین" icon="globe" title="اتصال اینترنت برقرار نیست"
    message="صفحاتی که قبلاً باز کرده‌اید از حافظه‌ی محلی در دسترس‌اند. پس از برقراری اتصال، دوباره تلاش کنید." />;
}
