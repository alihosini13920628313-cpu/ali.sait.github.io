'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/client';

export function DeleteContentButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { push } = useToast();

  const del = async () => {
    setBusy(true);
    try {
      await api(`/api/admin/content/${id}`, { method: 'DELETE' });
      push({ kind: 'success', title: 'محتوا حذف شد' });
      setOpen(false);
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="icon-btn h-7 w-7 text-danger hover:bg-danger/10" title="حذف"><Icon name="trash" size={13} /></button>
      <Modal open={open} onClose={() => setOpen(false)} title="حذف محتوا" size="sm"
        footer={<>
          <button onClick={() => setOpen(false)} className="btn-secondary btn-sm">انصراف</button>
          <button onClick={del} disabled={busy} className="btn-danger btn-sm">{busy ? 'در حال حذف…' : 'حذف قطعی'}</button>
        </>}>
        <p className="text-[13px] leading-7 text-muted">آیا از حذف «<strong className="text-fg">{title}</strong>» مطمئن هستید؟ این عمل بازگشت‌پذیر نیست و تمام نسخه‌ها، بوکمارک‌ها و آمار مرتبط حذف می‌شوند.</p>
      </Modal>
    </>
  );
}

/* ── AI settings + knowledge base ── */
export function AISettingsPanel({ initial, stats }: { initial: any; stats: { chunks: number; usage: number; recent: any[] } }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState('');
  const [chunks, setChunks] = useState(stats.chunks);
  const { push } = useToast();

  const save = async () => {
    setBusy('save');
    try {
      await api('/api/admin/ai', { method: 'PUT', body: JSON.stringify({ ...form, temperature: Number(form.temperature), topK: Number(form.topK), maxTokens: Number(form.maxTokens) }) });
      push({ kind: 'success', title: 'تنظیمات دستیار ذخیره شد' });
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(''); }
  };

  const reindex = async () => {
    setBusy('reindex');
    try {
      const r = await api<{ chunks: number; documents: number }>('/api/admin/ai', { method: 'POST' });
      setChunks(r.chunks);
      push({ kind: 'success', title: 'پایگاه دانش بازسازی شد', body: `${r.chunks} قطعه از ${r.documents} سند نمایه شد.` });
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(''); }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-extrabold">دستیار هوشمند و پایگاه دانش</h1>
        <p className="mt-1 text-[12.5px] text-muted">پرامپت سیستمی، پارامترهای بازیابی و مدیریت نمایه‌ی RAG.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-[12px] text-muted">قطعه‌های نمایه‌شده</p><p className="mt-1.5 text-2xl font-extrabold tabular">{chunks.toLocaleString('fa-IR')}</p></div>
        <div className="card p-4"><p className="text-[12px] text-muted">پاسخ‌های تولیدشده</p><p className="mt-1.5 text-2xl font-extrabold tabular">{stats.usage.toLocaleString('fa-IR')}</p></div>
        <div className="card flex items-center p-4">
          <button onClick={reindex} disabled={!!busy} className="btn-primary btn-sm w-full">
            <Icon name="refresh" size={14} />{busy === 'reindex' ? 'در حال بازسازی…' : 'بازسازی پایگاه دانش'}
          </button>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">نام دستیار</label>
            <input className="input" value={form.assistantName} onChange={(e) => setForm({ ...form, assistantName: e.target.value })} />
          </div>
          <div><label className="label">تعداد اسناد بازیابی (Top-K): {Number(form.topK).toLocaleString('fa-IR')}</label>
            <input type="range" min={1} max={15} value={form.topK} onChange={(e) => setForm({ ...form, topK: e.target.value })} className="w-full accent-brand-600" />
          </div>
          <div><label className="label">دما (Temperature): {form.temperature}</label>
            <input type="range" min={0} max={1} step={0.05} value={form.temperature} onChange={(e) => setForm({ ...form, temperature: e.target.value })} className="w-full accent-brand-600" />
          </div>
          <div><label className="label">حداکثر توکن پاسخ</label>
            <input type="number" className="input" value={form.maxTokens} onChange={(e) => setForm({ ...form, maxTokens: e.target.value })} />
          </div>
        </div>
        <div><label className="label">دستورالعمل سیستمی (System Prompt)</label>
          <textarea className="textarea min-h-[200px] font-mono text-[12px] leading-7" value={form.systemPrompt} onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })} />
          <p className="hint">قوانین ضدتوهم را حذف نکنید؛ دستیار باید فقط بر پایه‌ی منابع سایت پاسخ دهد.</p>
        </div>
        <button onClick={save} disabled={!!busy} className="btn-primary btn-sm">{busy === 'save' ? 'در حال ذخیره…' : 'ذخیره تنظیمات'}</button>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 text-[14px] font-extrabold">آخرین پرسش‌های کاربران</h2>
        {stats.recent.length ? (
          <ul className="space-y-2">
            {stats.recent.map((m, i) => (
              <li key={i} className="flex items-start gap-2.5 rounded-sm border border-line p-2.5 text-[12.5px]">
                <Icon name="search" size={13} className="mt-1 shrink-0 text-subtle" />
                <span className="flex-1">{m.content}</span>
                <span className="shrink-0 text-[10px] text-subtle">{new Date(m.createdAt).toLocaleDateString('fa-IR')}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-[13px] text-muted">هنوز پرسشی ثبت نشده است.</p>}
      </div>
    </div>
  );
}

/* ── Recommendation engine tuning ── */
export function RecoSettingsPanel({ initial, feedback, boosted, excluded }: { initial: any; feedback: any; boosted: any[]; excluded: any[] }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState('');
  const { push } = useToast();
  const router = useRouter();

  const numeric = (k: string) => ({ value: form[k], onChange: (e: any) => setForm({ ...form, [k]: Number(e.target.value) }) });

  const save = async () => {
    setBusy('save');
    try {
      const payload = Object.fromEntries(Object.entries(form).filter(([k]) => k !== 'id' && k !== 'updatedAt').map(([k, v]) => [k, Number(v)]));
      await api('/api/admin/reco', { method: 'PUT', body: JSON.stringify(payload) });
      push({ kind: 'success', title: 'وزن‌های موتور پیشنهاد ذخیره شد' });
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.issues?.[0]?.message ?? e.message }); }
    finally { setBusy(''); }
  };

  const recalc = async () => {
    setBusy('recalc');
    try {
      const r = await api<{ updated: number }>('/api/admin/reco', { method: 'POST', body: JSON.stringify({ action: 'recalculate' }) });
      push({ kind: 'success', title: 'امتیازها بازمحاسبه شد', body: `${r.updated} محتوا به‌روزرسانی شد.` });
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(''); }
  };

  const weightSum = ['wPopularity', 'wContent', 'wCollaborative', 'wFreshness'].reduce((s, k) => s + Number(form[k]), 0);

  const Slider = ({ k, label, max = 1, step = 0.05 }: { k: string; label: string; max?: number; step?: number }) => (
    <div>
      <label className="label flex justify-between">{label}<span className="tabular text-brand-600">{Number(form[k]).toFixed(2)}</span></label>
      <input type="range" min={0} max={max} step={step} {...numeric(k)} className="w-full accent-brand-600" />
    </div>
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">موتور پیشنهاد</h1>
          <p className="mt-1 text-[12.5px] text-muted">وزن راهبردها، پارامترهای امتیاز روند و کنترل دستی محتوا.</p>
        </div>
        <button onClick={recalc} disabled={!!busy} className="btn-primary btn-sm">
          <Icon name="refresh" size={14} />{busy === 'recalc' ? 'در حال محاسبه…' : 'بازمحاسبه امتیازها'}
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-[12px] text-muted">بازخورد مثبت</p><p className="mt-1.5 text-2xl font-extrabold tabular text-success">{feedback.relevant.toLocaleString('fa-IR')}</p></div>
        <div className="card p-4"><p className="text-[12px] text-muted">بازخورد منفی</p><p className="mt-1.5 text-2xl font-extrabold tabular text-danger">{feedback.notRelevant.toLocaleString('fa-IR')}</p></div>
        <div className="card p-4"><p className="text-[12px] text-muted">دقت پیشنهاد</p>
          <p className="mt-1.5 text-2xl font-extrabold tabular">{feedback.precision !== null ? `${Math.round(feedback.precision * 100).toLocaleString('fa-IR')}٪` : '—'}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card space-y-4 p-5">
          <h2 className="text-[14px] font-extrabold">وزن راهبردها</h2>
          <Slider k="wPopularity" label="محبوبیت (Cold Start)" />
          <Slider k="wContent" label="شباهت محتوایی (TF-IDF)" />
          <Slider k="wCollaborative" label="فیلترینگ مشارکتی" />
          <Slider k="wFreshness" label="تازگی" />
          <p className={`text-[12px] tabular ${Math.abs(weightSum - 1) < 0.02 ? 'text-success' : 'text-warning'}`}>
            مجموع وزن‌ها: {weightSum.toFixed(2)} {Math.abs(weightSum - 1) < 0.02 ? '(متوازن)' : '(بهتر است نزدیک ۱ باشد)'}
          </p>
        </div>

        <div className="card space-y-4 p-5">
          <h2 className="text-[14px] font-extrabold">پارامترهای امتیاز روند</h2>
          <Slider k="trendViewW" label="وزن بازدید" max={5} step={0.25} />
          <Slider k="trendLikeW" label="وزن لایک" max={10} step={0.5} />
          <Slider k="trendBookmarkW" label="وزن بوکمارک" max={10} step={0.5} />
          <Slider k="trendDownloadW" label="وزن دانلود" max={10} step={0.5} />
          <div>
            <label className="label flex justify-between">نیمه‌عمر میرایی (ساعت)<span className="tabular text-brand-600">{Number(form.halfLifeHours).toLocaleString('fa-IR')}</span></label>
            <input type="range" min={12} max={720} step={12} {...numeric('halfLifeHours')} className="w-full accent-brand-600" />
          </div>
          <div>
            <label className="label">آستانه محبوبیت</label>
            <input type="number" className="input" {...numeric('popularityThreshold')} />
          </div>
        </div>
      </div>

      <button onClick={save} disabled={!!busy} className="btn-primary btn-sm">{busy === 'save' ? 'در حال ذخیره…' : 'ذخیره وزن‌ها'}</button>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-[14px] font-extrabold">محتوای تقویت‌شده</h2>
          {boosted.length ? (
            <ul className="space-y-2 text-[12.5px]">
              {boosted.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 rounded-sm border border-line p-2.5">
                  <span className="truncate">{b.title}</span>
                  <span className={`badge ${b.boost > 0 ? 'badge-success' : 'badge-danger'} tabular`}>{b.boost > 0 ? '+' : ''}{b.boost}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-[13px] text-muted">محتوای تقویت‌شده‌ای وجود ندارد. از ویرایشگر هر محتوا می‌توانید Boost تنظیم کنید.</p>}
        </div>
        <div className="card p-5">
          <h2 className="mb-3 text-[14px] font-extrabold">محتوای مستثنی‌شده</h2>
          {excluded.length ? (
            <ul className="space-y-2 text-[12.5px]">
              {excluded.map((b) => <li key={b.id} className="truncate rounded-sm border border-line p-2.5">{b.title}</li>)}
            </ul>
          ) : <p className="text-[13px] text-muted">همه‌ی محتواها در موتور پیشنهاد لحاظ می‌شوند.</p>}
        </div>
      </div>
    </div>
  );
}

/* ── User management ── */
export function UserTable({ users }: { users: any[] }) {
  const router = useRouter();
  const { push } = useToast();
  const [busy, setBusy] = useState('');

  const update = async (userId: string, patch: any) => {
    setBusy(userId);
    try {
      await api('/api/admin/users', { method: 'PATCH', body: JSON.stringify({ userId, ...patch }) });
      push({ kind: 'success', title: 'کاربر به‌روزرسانی شد' });
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(''); }
  };

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="border-b border-line bg-line/25">
            {['کاربر', 'نقش', 'فعالیت', 'وضعیت', 'عملیات'].map((h) => <th key={h} className="px-3 py-2.5 text-start font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-line last:border-0 hover:bg-line/15">
              <td className="px-3 py-2.5">
                <p className="font-semibold">{u.name}</p>
                <p className="font-mono text-[10px] text-subtle" dir="ltr">{u.email}</p>
              </td>
              <td className="px-3 py-2.5">
                <select disabled={busy === u.id} defaultValue={u.roles[0]?.role.name ?? 'USER'}
                  onChange={(e) => update(u.id, { role: e.target.value })}
                  className="select h-8 w-auto py-1 text-[11.5px]">
                  {['ADMIN', 'EDITOR', 'AUTHOR', 'USER'].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </td>
              <td className="px-3 py-2.5 tabular text-muted">
                {u._count.views.toLocaleString('fa-IR')} بازدید · {u._count.bookmarks.toLocaleString('fa-IR')} ذخیره
              </td>
              <td className="px-3 py-2.5">
                <span className={u.isActive ? 'badge-success' : 'badge-danger'}>{u.isActive ? 'فعال' : 'غیرفعال'}</span>
                {!u.emailVerified && <span className="badge-warning ms-1">تأییدنشده</span>}
              </td>
              <td className="px-3 py-2.5">
                <button disabled={busy === u.id} onClick={() => update(u.id, { isActive: !u.isActive })}
                  className={`btn-sm ${u.isActive ? 'btn-secondary' : 'btn-primary'}`}>
                  {u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Backup ── */
export function BackupPanel({ records, counts }: { records: any[]; counts: any }) {
  const [list, setList] = useState(records);
  const [busy, setBusy] = useState(false);
  const { push } = useToast();

  const run = async () => {
    setBusy(true);
    try {
      const r = await api<{ records: any[] }>('/api/admin/backup', { method: 'POST' });
      setList([...r.records, ...list]);
      push({ kind: 'success', title: 'پشتیبان‌گیری انجام شد' });
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">پشتیبان‌گیری</h1>
          <p className="mt-1 text-[12.5px] text-muted">نسخه‌ی پشتیبان پایگاه داده و خروجی قابل حمل محتوا.</p>
        </div>
        <button onClick={run} disabled={busy} className="btn-primary btn-sm"><Icon name="database" size={14} />{busy ? 'در حال اجرا…' : 'ایجاد پشتیبان'}</button>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['محتوا', counts.content], ['کاربران', counts.users], ['فایل‌ها', counts.files]].map(([l, v]: any) => (
          <div key={l} className="card p-4"><p className="text-[12px] text-muted">{l}</p><p className="mt-1.5 text-2xl font-extrabold tabular">{v.toLocaleString('fa-IR')}</p></div>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead><tr className="border-b border-line bg-line/25">{['نوع', 'مسیر', 'حجم', 'وضعیت', 'تاریخ'].map((h) => <th key={h} className="px-3 py-2.5 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted">هنوز پشتیبانی ایجاد نشده است.</td></tr>}
            {list.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="px-3 py-2.5"><span className="badge-muted">{r.kind}</span></td>
                <td className="max-w-[280px] truncate px-3 py-2.5 font-mono text-[10px] text-subtle" dir="ltr">{r.path}</td>
                <td className="px-3 py-2.5 tabular text-muted">{(r.sizeBytes / 1024).toFixed(0)} KB</td>
                <td className="px-3 py-2.5"><span className={r.status === 'OK' ? 'badge-success' : 'badge-danger'}>{r.status}</span></td>
                <td className="px-3 py-2.5 tabular text-subtle">{new Date(r.createdAt).toLocaleString('fa-IR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
