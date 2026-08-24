'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { bytes, dateShort } from '@/lib/format';

export function FileManager({ files, contents }: { files: any[]; contents: { id: string; title: string }[] }) {
  const router = useRouter();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState({ title: '', description: '', contentId: '', requiresAuth: true });
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async () => {
    const file = inputRef.current?.files?.[0];
    if (!file) { push({ kind: 'warning', title: 'فایلی انتخاب نشده است' }); return; }
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', meta.title || file.name);
    fd.append('description', meta.description);
    if (meta.contentId) fd.append('contentId', meta.contentId);
    fd.append('requiresAuth', String(meta.requiresAuth));

    const csrf = document.cookie.split('; ').find((c) => c.startsWith('kavosh_csrf='))?.split('=')[1] ?? '';
    try {
      const res = await fetch('/api/admin/files', { method: 'POST', body: fd, headers: { 'x-csrf-token': decodeURIComponent(csrf) } });
      const data = await res.json();
      if (!res.ok || data.ok === false) throw new Error(data.error || 'خطا در آپلود');
      push({ kind: 'success', title: 'فایل بارگذاری شد' });
      setMeta({ title: '', description: '', contentId: '', requiresAuth: true });
      if (inputRef.current) inputRef.current.value = '';
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
    finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('این فایل حذف شود؟')) return;
    const csrf = document.cookie.split('; ').find((c) => c.startsWith('kavosh_csrf='))?.split('=')[1] ?? '';
    await fetch(`/api/admin/files?id=${id}`, { method: 'DELETE', headers: { 'x-csrf-token': decodeURIComponent(csrf) } });
    push({ kind: 'success', title: 'فایل حذف شد' });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-extrabold">مدیریت فایل‌ها</h1>
        <p className="mt-1 text-[12.5px] text-muted">آپلود امن با اعتبارسنجی نوع MIME، بررسی امضای فایل و سقف ۲۵ مگابایت.</p>
      </header>

      <div className="card space-y-3.5 p-5">
        <h2 className="text-[14px] font-extrabold">بارگذاری فایل جدید</h2>
        <input ref={inputRef} type="file" className="input py-2 text-[12.5px] file:me-3 file:rounded-sm file:border-0 file:bg-brand-500/12 file:px-3 file:py-1.5 file:text-brand-600" />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input text-[12.5px]" placeholder="عنوان نمایشی" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} />
          <select className="select text-[12.5px]" value={meta.contentId} onChange={(e) => setMeta({ ...meta, contentId: e.target.value })}>
            <option value="">— بدون اتصال به محتوا —</option>
            {contents.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <input className="input text-[12.5px]" placeholder="توضیح" value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} />
        <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
          <input type="checkbox" className="checkbox" checked={meta.requiresAuth} onChange={(e) => setMeta({ ...meta, requiresAuth: e.target.checked })} />
          دانلود فقط برای کاربران واردشده
        </label>
        <button onClick={upload} disabled={busy} className="btn-primary btn-sm"><Icon name="download" size={13} className="rotate-180" />{busy ? 'در حال بارگذاری…' : 'بارگذاری'}</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead><tr className="border-b border-line bg-line/25">{['فایل', 'نوع', 'حجم', 'دانلود', 'محتوا', 'تاریخ', ''].map((h) => <th key={h} className="px-3 py-2.5 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {files.map((f) => (
              <tr key={f.id} className="border-b border-line last:border-0">
                <td className="max-w-[200px] truncate px-3 py-2.5 font-semibold">{f.title}</td>
                <td className="px-3 py-2.5"><span className="badge-muted">{f.kind}</span></td>
                <td className="px-3 py-2.5 tabular text-muted">{bytes(f.sizeBytes)}</td>
                <td className="px-3 py-2.5 tabular text-muted">{f.downloadCount.toLocaleString('fa-IR')}</td>
                <td className="max-w-[160px] truncate px-3 py-2.5 text-subtle">{f.content?.title ?? '—'}</td>
                <td className="px-3 py-2.5 tabular text-subtle">{dateShort(f.createdAt)}</td>
                <td className="px-3 py-2.5">
                  <button onClick={() => remove(f.id)} className="icon-btn h-7 w-7 text-danger" aria-label="حذف"><Icon name="trash" size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
