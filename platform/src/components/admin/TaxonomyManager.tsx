'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/client';

export function TaxonomyManager({ categories, tags }: { categories: any[]; tags: any[] }) {
  const router = useRouter();
  const { push } = useToast();
  const [cat, setCat] = useState({ slug: '', name: '', nameEn: '', icon: '', color: '#6366f1', description: '' });
  const [tag, setTag] = useState({ slug: '', name: '' });
  const [busy, setBusy] = useState('');

  const save = async (kind: 'category' | 'tag') => {
    setBusy(kind);
    try {
      await api('/api/admin/taxonomy', { method: 'POST', body: JSON.stringify({ kind, data: kind === 'category' ? cat : tag }) });
      push({ kind: 'success', title: kind === 'category' ? 'دسته ذخیره شد' : 'برچسب ذخیره شد' });
      if (kind === 'category') setCat({ slug: '', name: '', nameEn: '', icon: '', color: '#6366f1', description: '' });
      else setTag({ slug: '', name: '' });
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.issues?.[0]?.message ?? e.message }); }
    finally { setBusy(''); }
  };

  const remove = async (kind: string, slug: string) => {
    if (!confirm('حذف شود؟')) return;
    try {
      await api(`/api/admin/taxonomy?kind=${kind}&slug=${slug}`, { method: 'DELETE' });
      push({ kind: 'success', title: 'حذف شد' });
      router.refresh();
    } catch (e: any) { push({ kind: 'error', title: 'خطا', body: e.message }); }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold">دسته‌بندی‌ها و برچسب‌ها</h1>
        <p className="mt-1 text-[12.5px] text-muted">ساختار موضوعی محتوا که در فیلترها، جست‌وجو و موتور پیشنهاد استفاده می‌شود.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">دسته‌بندی جدید</h2>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="input text-[12.5px]" placeholder="اسلاگ (english)" dir="ltr" value={cat.slug} onChange={(e) => setCat({ ...cat, slug: e.target.value })} />
              <input className="input text-[12.5px]" placeholder="نام فارسی" value={cat.name} onChange={(e) => setCat({ ...cat, name: e.target.value })} />
              <input className="input text-[12.5px]" placeholder="نام انگلیسی" dir="ltr" value={cat.nameEn} onChange={(e) => setCat({ ...cat, nameEn: e.target.value })} />
              <input className="input text-[12.5px]" placeholder="آیکون" dir="ltr" value={cat.icon} onChange={(e) => setCat({ ...cat, icon: e.target.value })} />
            </div>
            <input className="input text-[12.5px]" placeholder="توضیح" value={cat.description} onChange={(e) => setCat({ ...cat, description: e.target.value })} />
            <button onClick={() => save('category')} disabled={busy === 'category'} className="btn-primary btn-sm"><Icon name="plus" size={13} />افزودن دسته</button>
          </div>
          <ul className="mt-5 space-y-1.5">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center gap-2 rounded-sm border border-line px-3 py-2 text-[12.5px]">
                <span className="flex-1">{c.name} <span className="font-mono text-[10px] text-subtle" dir="ltr">/{c.slug}</span></span>
                <span className="badge-muted tabular">{c._count.contents.toLocaleString('fa-IR')}</span>
                <button onClick={() => remove('category', c.slug)} className="icon-btn h-6 w-6 text-danger" aria-label="حذف"><Icon name="trash" size={12} /></button>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">برچسب جدید</h2>
          <div className="flex gap-2">
            <input className="input text-[12.5px]" placeholder="اسلاگ" dir="ltr" value={tag.slug} onChange={(e) => setTag({ ...tag, slug: e.target.value })} />
            <input className="input text-[12.5px]" placeholder="نام" value={tag.name} onChange={(e) => setTag({ ...tag, name: e.target.value })} />
            <button onClick={() => save('tag')} disabled={busy === 'tag'} className="btn-primary btn-sm shrink-0"><Icon name="plus" size={13} /></button>
          </div>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span key={t.id} className="chip !py-1 !text-[11px]">
                {t.name}<span className="tabular opacity-60">{t._count.contents.toLocaleString('fa-IR')}</span>
                <button onClick={() => remove('tag', t.slug)} className="text-danger" aria-label="حذف"><Icon name="close" size={10} /></button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
