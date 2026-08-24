import { ErrorPage } from '@/components/layout/ErrorPage';

export const metadata = { title: 'خطای سرور', robots: { index: false } };

export default function Page() {
  return <ErrorPage code="۵۰۰" icon="warn" title="خطای سرور"
    message="مشکلی در سرور رخ داده است. رویداد ثبت شد و در حال بررسی است." />;
}
