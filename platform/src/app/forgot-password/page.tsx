import Link from 'next/link';
import { AuthShell, ForgotForm } from '@/components/auth/AuthForms';

export const metadata = { title: 'بازیابی رمز عبور', robots: { index: false } };

export default function Page() {
  return (
    <AuthShell title="بازیابی رمز عبور" subtitle="ایمیل حساب خود را وارد کنید تا لینک بازنشانی رمز برایتان ارسال شود."
      footer={<Link href="/login" className="link">بازگشت به صفحه ورود</Link>}>
      <ForgotForm />
    </AuthShell>
  );
}
