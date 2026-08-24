import { AuthShell, ResetForm } from '@/components/auth/AuthForms';
import Link from 'next/link';

export const metadata = { title: 'تعیین رمز جدید', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <AuthShell title="لینک نامعتبر" subtitle="توکن بازیابی در آدرس یافت نشد.">
        <Link href="/forgot-password" className="btn-primary w-full">درخواست لینک جدید</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="تعیین رمز عبور جدید" subtitle="یک رمز قوی انتخاب کنید؛ حداقل ۱۰ کاراکتر شامل حرف بزرگ، کوچک، رقم و نماد.">
      <ResetForm token={token} />
    </AuthShell>
  );
}
