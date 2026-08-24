'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/client';

export function InterestPicker({
  options, initial, profile,
}: { options: { slug: string; name: string; kind: string }[]; initial: string[]; profile: { topic: string; weight: number; source: string }[] }) {
  const [selected, setSelected] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  const toggle = (slug: string) => setSelected((s) => (s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug]));

  const save = async () => {
    setBusy(true);
    try {
      await api('/api/interests', { method: 'POST', body: JSON.stringify({ topics: selected }) });
      push({ kind: 'success', title: 'علاقه‌مندی‌ها ذخیره شد', body: 'پیشنهادها بر اساس انتخاب شما به‌روزرسانی شد.' });
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  const behaviour = profile.filter((p) => p.source === 'BEHAVIOR').slice(0, 10);

  return (
    <div className="space-y-8">
      <section className="card p-5">
        <h2 className="text-[15px] font-extrabold">موضوعات مورد علاقه‌ی خود را انتخاب کنید</h2>
        <p className="mt-1.5 text-[13px] leading-7 text-muted">این انتخاب‌ها با وزن بالا در موتور پیشنهاد استفاده می‌شوند و مسئله‌ی شروع سرد را حل می‌کنند.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {options.map((o) => (
            <button key={o.slug} onClick={() => toggle(o.slug)} aria-pressed={selected.includes(o.slug)}
              className={`chip ${selected.includes(o.slug) ? 'chip-active' : ''}`}>
              {selected.includes(o.slug) && <Icon name="check" size={11} />}{o.name}
            </button>
          ))}
        </div>
        <button onClick={save} disabled={busy} className="btn-primary btn-sm mt-5">
          {busy ? 'در حال ذخیره…' : `ذخیره (${selected.length.toLocaleString('fa-IR')} مورد)`}
        </button>
      </section>

      {behaviour.length > 0 && (
        <section className="card p-5">
          <h2 className="text-[15px] font-extrabold">پروفایل علاقه‌ی استخراج‌شده از رفتار شما</h2>
          <p className="mt-1.5 text-[13px] leading-7 text-muted">این وزن‌ها به‌صورت خودکار از مطالعه، ذخیره‌ها و لایک‌های شما محاسبه شده‌اند.</p>
          <div className="mt-4 space-y-2.5">
            {behaviour.map((p) => (
              <div key={p.topic}>
                <div className="mb-1 flex justify-between text-[12px]">
                  <span className="text-muted" dir="ltr">{p.topic}</span>
                  <span className="tabular font-semibold">{p.weight.toFixed(2)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                  <div className="h-full rounded-full" style={{ width: `${p.weight * 100}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
