import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AuthShell, LoginForm } from '@/components/auth/AuthForms';
import { getCurrentUser } from '@/lib/auth';

export const metadata = { title: 'ورود', description: 'ورود به حساب کاربری کاوش', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect('/dashboard');
  const { next } = await searchParams;
  return (
    <AuthShell title="ورود به کاوش" subtitle="برای مطالعه‌ی کامل، ذخیره‌سازی و دریافت پیشنهادهای شخصی‌سازی‌شده وارد شوید."
      footer={<>حساب ندارید؟ <Link href="/register" className="link font-semibold">ثبت‌نام کنید</Link></>}>
      <LoginForm next={next} />
    </AuthShell>
  );
}
