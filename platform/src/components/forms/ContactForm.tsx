'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { Field } from '@/components/auth/AuthForms';
import { api } from '@/lib/client';

export function ContactForm() {
  const { push } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      await api('/api/contact', { method: 'POST', body: JSON.stringify(form) });
      setSent(true);
      push({ kind: 'success', title: 'پیام ارسال شد', body: 'در اولین فرصت پاسخ داده می‌شود.' });
    } catch (err: any) {
      if (err.issues) setErrors(Object.fromEntries(err.issues.map((i: any) => [i.path, i.message])));
      else setErrors({ _: err.status === 429 ? 'تعداد پیام‌های ارسالی زیاد است. بعداً تلاش کنید.' : err.message });
    } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <div className="empty-state">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-success/12 text-success"><Icon name="check" size={22} /></span>
        <p className="font-bold">پیام شما دریافت شد</p>
        <p className="max-w-sm text-[13px] leading-7 text-muted">سپاس از تماس شما. معمولاً ظرف چند روز کاری پاسخ داده می‌شود.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5 sm:p-6" noValidate>
      {errors._ && <div className="rounded-sm border border-danger/40 bg-danger/8 p-3 text-[13px] text-danger">{errors._}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام" error={errors.name} required>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
        </Field>
        <Field label="ایمیل" error={errors.email} required>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" dir="ltr" />
        </Field>
      </div>
      <Field label="موضوع" error={errors.subject} required>
        <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input" />
      </Field>
      <Field label="پیام" error={errors.message} hint="حداقل ۲۰ کاراکتر" required>
        <textarea required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="textarea" rows={6} />
      </Field>
      {/* honeypot — hidden from humans, catches naive bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })}
        className="absolute h-0 w-0 opacity-0" style={{ position: 'absolute', left: '-9999px' }} />
      <button disabled={busy} className="btn-primary w-full sm:w-auto">
        <Icon name="send" size={15} />{busy ? 'در حال ارسال…' : 'ارسال پیام'}
      </button>
    </form>
  );
}
