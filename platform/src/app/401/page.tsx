import { ErrorPage } from '@/components/layout/ErrorPage';

export const metadata = { title: 'نیاز به ورود', robots: { index: false } };

export default function Page() {
  return <ErrorPage code="401" icon="lock" title="نیاز به ورود" message="برای دسترسی به این بخش باید وارد حساب کاربری خود شوید." />;
}
