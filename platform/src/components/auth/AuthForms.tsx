'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/client';
import { passwordStrength } from '@/lib/password-policy';

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-12">
      <div className="absolute inset-0 aurora" aria-hidden />
      <div className="absolute inset-0 grid-backdrop" aria-hidden />
      <div className="relative w-full max-w-md animate-fade-up">
        <Link href="/" className="mx-auto mb-6 flex w-fit items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-md text-white"
            style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
            <Icon name="sparkles" size={19} />
          </span>
          <span className="text-lg font-extrabold">کاوش</span>
        </Link>
        <div className="card p-6 sm:p-7">
          <h1 className="text-xl font-extrabold">{title}</h1>
          <p className="mt-1.5 text-[13px] leading-7 text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-[13px] text-muted">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div>
      <label className="label">{label} {required && <span className="text-danger">*</span>}</label>
      {children}
      {error && <p className="error-text"><Icon name="warn" size={12} />{error}</p>}
      {hint && !error && <p className="hint">{hint}</p>}
    </div>
  );
}

/* ─────────────────────────── Login ─────────────────────────── */
export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify(form) });
      push({ kind: 'success', title: 'خوش آمدید!' });
      router.push(next || '/dashboard');
      router.refresh();
    } catch (err: any) {
      if (err.issues) setErrors(Object.fromEntries(err.issues.map((i: any) => [i.path, i.message])));
      else setErrors({ _: err.message });
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {errors._ && <div className="rounded-sm border border-danger/40 bg-danger/8 p-3 text-[13px] text-danger">{errors._}</div>}
      <Field label="ایمیل" error={errors.email} required>
        <input type="email" autoComplete="email" required value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" dir="ltr" placeholder="you@example.com" />
      </Field>
      <Field label="رمز عبور" error={errors.password} required>
        <div className="relative">
          <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} className="input pe-11" dir="ltr" />
          <button type="button" onClick={() => setShow(!show)} className="icon-btn absolute end-1.5 top-1/2 -translate-y-1/2" aria-label={show ? 'پنهان کردن رمز' : 'نمایش رمز'}>
            <Icon name="eye" size={15} />
          </button>
        </div>
      </Field>
      <div className="flex items-center justify-between text-[12.5px]">
        <label className="flex cursor-pointer items-center gap-2 text-muted">
          <input type="checkbox" className="checkbox" defaultChecked /> مرا به خاطر بسپار
        </label>
        <Link href="/forgot-password" className="link font-semibold">فراموشی رمز عبور</Link>
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? 'در حال ورود…' : 'ورود به حساب'}
      </button>
      <div className="rounded-sm border border-line bg-surface p-3 text-[11.5px] leading-6 text-muted">
        <p className="mb-1 font-semibold text-fg">حساب‌های نمونه (محیط توسعه):</p>
        <p dir="ltr">admin@kavosh.dev · Admin!2026#Kavosh</p>
        <p dir="ltr">demo@kavosh.dev · Demo!2026#User</p>
      </div>
    </form>
  );
}

/* ─────────────────────────── Register ─────────────────────────── */
export function RegisterForm() {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', acceptTerms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const strength = passwordStrength(form.password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      await api('/api/auth/register', { method: 'POST', body: JSON.stringify(form) });
      push({ kind: 'success', title: 'حساب شما ساخته شد 🎉', body: 'اکنون موضوعات مورد علاقه‌تان را انتخاب کنید.' });
      router.push('/dashboard/interests');
      router.refresh();
    } catch (err: any) {
      if (err.issues) setErrors(Object.fromEntries(err.issues.map((i: any) => [i.path, i.message])));
      else setErrors({ _: err.message });
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {errors._ && <div className="rounded-sm border border-danger/40 bg-danger/8 p-3 text-[13px] text-danger">{errors._}</div>}
      <Field label="نام و نام خانوادگی" error={errors.name} required>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" autoComplete="name" />
      </Field>
      <Field label="نام کاربری" error={errors.username} hint="فقط حروف انگلیسی کوچک، عدد، خط تیره" required>
        <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} className="input" dir="ltr" autoComplete="username" />
      </Field>
      <Field label="ایمیل" error={errors.email} required>
        <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" dir="ltr" autoComplete="email" />
      </Field>
      <Field label="رمز عبور" error={errors.password} required>
        <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" dir="ltr" autoComplete="new-password" />
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full transition-all"
              style={{ width: `${strength}%`, background: strength < 40 ? 'rgb(var(--danger))' : strength < 70 ? 'rgb(var(--warning))' : 'rgb(var(--success))' }} />
          </div>
          <span className="text-[11px] text-subtle">{strength < 40 ? 'ضعیف' : strength < 70 ? 'متوسط' : 'قوی'}</span>
        </div>
        <p className="hint">حداقل ۱۰ کاراکتر، شامل حرف بزرگ، کوچک، رقم و نماد.</p>
      </Field>
      <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] text-muted">
        <input type="checkbox" className="checkbox mt-0.5" checked={form.acceptTerms} onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })} />
        <span><Link href="/terms" className="link">شرایط استفاده</Link> و <Link href="/privacy" className="link">حریم خصوصی</Link> را می‌پذیرم.</span>
      </label>
      {errors.acceptTerms && <p className="error-text"><Icon name="warn" size={12} />{errors.acceptTerms}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'در حال ساخت حساب…' : 'ساخت حساب رایگان'}</button>
    </form>
  );
}

/* ─────────────────────────── Forgot / Reset ─────────────────────────── */
export function ForgotForm() {
  const { push } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ message: string; devToken?: string }>('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setSent(r.devToken ?? '');
      push({ kind: 'success', title: 'درخواست ثبت شد', body: r.message });
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  if (sent !== null) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/12 text-success"><Icon name="mail" size={22} /></span>
        <p className="text-[13px] leading-7 text-muted">اگر این ایمیل در سامانه ثبت شده باشد، لینک بازیابی برای شما ارسال می‌شود.</p>
        {sent && (
          <div className="rounded-sm border border-warning/40 bg-warning/8 p-3 text-start text-[12px]">
            <p className="mb-1 font-semibold">محیط توسعه — لینک مستقیم:</p>
            <Link href={`/reset-password?token=${sent}`} className="link break-all font-mono text-[11px]">/reset-password?token={sent}</Link>
          </div>
        )}
        <Link href="/login" className="btn-secondary w-full">بازگشت به ورود</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="ایمیل حساب" required>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" dir="ltr" />
      </Field>
      <button disabled={busy} className="btn-primary w-full">{busy ? 'در حال ارسال…' : 'ارسال لینک بازیابی'}</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const { push } = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const strength = passwordStrength(password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      push({ kind: 'success', title: 'رمز عبور تغییر کرد', body: 'اکنون می‌توانید وارد شوید.' });
      router.push('/login');
    } catch (e: any) { setError(e.issues?.[0]?.message ?? e.message); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <div className="rounded-sm border border-danger/40 bg-danger/8 p-3 text-[13px] text-danger">{error}</div>}
      <Field label="رمز عبور جدید" required>
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" dir="ltr" autoComplete="new-password" />
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full" style={{ width: `${strength}%`, background: strength < 40 ? 'rgb(var(--danger))' : strength < 70 ? 'rgb(var(--warning))' : 'rgb(var(--success))' }} />
        </div>
      </Field>
      <button disabled={busy} className="btn-primary w-full">{busy ? 'در حال تغییر…' : 'تغییر رمز عبور'}</button>
      <p className="hint text-center">پس از تغییر رمز، تمام نشست‌های فعال شما بسته می‌شوند.</p>
    </form>
  );
}
