'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { Field } from '@/components/auth/AuthForms';
import { api } from '@/lib/client';

export function SettingsForm({ user }: { user: { name: string; bio: string | null; email: string; username: string } }) {
  const { push } = useToast();
  const router = useRouter();
  const [profile, setProfile] = useState({ name: user.name, bio: user.bio ?? '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy('profile'); setErrors({});
    try {
      await api('/api/profile', { method: 'PUT', body: JSON.stringify(profile) });
      push({ kind: 'success', title: 'پروفایل به‌روزرسانی شد' });
      router.refresh();
    } catch (e: any) { setErrors({ profile: e.issues?.[0]?.message ?? e.message }); }
    finally { setBusy(''); }
  };

  const changePw = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy('pw'); setErrors({});
    try {
      await api('/api/profile/password', { method: 'PUT', body: JSON.stringify(pw) });
      push({ kind: 'success', title: 'رمز عبور تغییر کرد', body: 'سایر نشست‌های شما بسته شدند.' });
      setPw({ currentPassword: '', newPassword: '' });
    } catch (e: any) { setErrors({ pw: e.issues?.[0]?.message ?? e.message }); }
    finally { setBusy(''); }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveProfile} className="card space-y-4 p-5">
        <h2 className="text-[15px] font-extrabold">اطلاعات پروفایل</h2>
        {errors.profile && <p className="error-text"><Icon name="warn" size={12} />{errors.profile}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام"><input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input" /></Field>
          <Field label="نام کاربری"><input value={user.username} disabled className="input opacity-60" dir="ltr" /></Field>
        </div>
        <Field label="ایمیل"><input value={user.email} disabled className="input opacity-60" dir="ltr" /></Field>
        <Field label="بیوگرافی" hint="حداکثر ۵۰۰ کاراکتر">
          <textarea value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} className="textarea" rows={3} />
        </Field>
        <button disabled={busy === 'profile'} className="btn-primary btn-sm">{busy === 'profile' ? 'در حال ذخیره…' : 'ذخیره تغییرات'}</button>
      </form>

      <form onSubmit={changePw} className="card space-y-4 p-5">
        <h2 className="text-[15px] font-extrabold">تغییر رمز عبور</h2>
        {errors.pw && <p className="error-text"><Icon name="warn" size={12} />{errors.pw}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="رمز فعلی" required>
            <input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="input" dir="ltr" autoComplete="current-password" />
          </Field>
          <Field label="رمز جدید" required>
            <input type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="input" dir="ltr" autoComplete="new-password" />
          </Field>
        </div>
        <button disabled={busy === 'pw'} className="btn-primary btn-sm">{busy === 'pw' ? 'در حال تغییر…' : 'تغییر رمز عبور'}</button>
        <p className="hint">پس از تغییر رمز، تمام نشست‌های دیگر شما بسته می‌شوند.</p>
      </form>

      <div className="card p-5">
        <h2 className="text-[15px] font-extrabold">داده‌های من</h2>
        <p className="mt-1.5 text-[13px] leading-7 text-muted">
          می‌توانید تاریخچه‌ی مطالعه‌ی خود را پاک کنید. این کار پیشنهادهای شخصی‌سازی‌شده را بازنشانی می‌کند.
        </p>
        <button
          onClick={async () => {
            if (!confirm('تاریخچه‌ی مطالعه‌ی شما پاک شود؟')) return;
            await api('/api/profile/history', { method: 'DELETE' }).catch(() => {});
            push({ kind: 'success', title: 'تاریخچه پاک شد' });
            router.refresh();
          }}
          className="btn-danger btn-sm mt-4"><Icon name="trash" size={13} />پاک کردن تاریخچه مطالعه</button>
      </div>
    </div>
  );
}
