import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AuthShell, RegisterForm } from '@/components/auth/AuthForms';
import { getCurrentUser } from '@/lib/auth';

export const metadata = { title: 'ثبت‌نام', description: 'ساخت حساب رایگان در کاوش', robots: { index: false } };

export default async function Page() {
  if (await getCurrentUser()) redirect('/dashboard');
  return (
    <AuthShell title="ساخت حساب رایگان" subtitle="در چند ثانیه عضو شوید و به تمام محتوای کاوش دسترسی کامل داشته باشید."
      footer={<>قبلاً ثبت‌نام کرده‌اید؟ <Link href="/login" className="link font-semibold">وارد شوید</Link></>}>
      <RegisterForm />
    </AuthShell>
  );
}
