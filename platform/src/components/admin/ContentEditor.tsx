'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { Tabs } from '@/components/ui/Primitives';
import { api } from '@/lib/client';
import { renderMarkdown } from '@/lib/markdown';

type Category = { id: string; name: string; slug: string };
type Tag = { slug: string; name: string };

const TYPES = [
  { value: 'ARTICLE', label: 'مقاله' }, { value: 'RESEARCH', label: 'پژوهش' },
  { value: 'PROJECT', label: 'پروژه' }, { value: 'PROGRAM', label: 'برنامه/ابزار' },
  { value: 'TUTORIAL', label: 'آموزش' }, { value: 'DOC', label: 'مستند' },
];
const STATUSES = [
  { value: 'DRAFT', label: 'پیش‌نویس' }, { value: 'REVIEW', label: 'در بازبینی' },
  { value: 'PUBLISHED', label: 'منتشرشده' }, { value: 'ARCHIVED', label: 'بایگانی' },
];

const emptyForm = {
  type: 'ARTICLE', slug: '', locale: 'fa', title: '', subtitle: '', excerpt: '', body: '',
  coverUrl: '', status: 'DRAFT', visibility: 'PUBLIC', previewChars: 900, version: 'v1.0',
  publishAt: '', featured: false, boost: 0, excluded: false, categoryId: '', tags: [] as string[],
  metaTitle: '', metaDescription: '', keywords: '', canonicalUrl: '', payload: {} as Record<string, any>,
  revisionNote: '',
};

const TOOLBAR = [
  { icon: 'book', label: 'H2', insert: ['## ', ''] },
  { icon: 'list', label: 'H3', insert: ['### ', ''] },
  { label: 'B', insert: ['**', '**'], bold: true },
  { label: 'I', insert: ['*', '*'], italic: true },
  { icon: 'external', label: 'لینک', insert: ['[', '](https://)'] },
  { icon: 'code', label: 'کد', insert: ['```python\n', '\n```'] },
  { icon: 'grid', label: 'جدول', insert: ['\n| ستون ۱ | ستون ۲ |\n|---|---|\n| مقدار | مقدار |\n', ''] },
  { icon: 'file', label: 'نقل‌قول', insert: ['> ', ''] },
  { icon: 'star', label: 'فرمول', insert: ['$$', '$$'] },
  { icon: 'grid', label: 'تصویر', insert: ['![توضیح](', ')'] },
];

export function ContentEditor({
  initial, categories, tags, contentId,
}: { initial?: any; categories: Category[]; tags: Tag[]; contentId?: string }) {
  const router = useRouter();
  const { push } = useToast();
  type FormState = typeof emptyForm & Record<string, any>;
  const [form, setForm] = useState<FormState>({ ...emptyForm, ...(initial ?? {}) });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autosavedAt, setAutosavedAt] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const draftKey = `kavosh-draft-${contentId ?? 'new'}`;

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));
  const setPayload = (k: string, v: any) => setForm((f) => ({ ...f, payload: { ...f.payload, [k]: v } }));

  /* ── Autosave to localStorage (never lose work) ── */
  useEffect(() => {
    if (!initial) {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        try {
          const d = JSON.parse(saved);
          if (d.title || d.body) setForm((f: FormState) => ({ ...f, ...d }));
        } catch { /* ignore */ }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      localStorage.setItem(draftKey, JSON.stringify(form));
      setAutosavedAt(new Date().toLocaleTimeString('fa-IR'));
    }, 2500);
    return () => clearTimeout(t);
  }, [form, draftKey]);

  const preview = useMemo(() => renderMarkdown(form.body), [form.body]);
  const wordCount = form.body.trim().split(/\s+/).filter(Boolean).length;

  const insert = (before: string, after: string) => {
    const ta = bodyRef.current;
    if (!ta) return;
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const next = value.slice(0, s) + before + value.slice(s, e) + after + value.slice(e);
    set({ body: next });
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(s + before.length, e + before.length); });
  };

  const addTag = (t: string) => {
    const slug = t.trim().toLowerCase().replace(/\s+/g, '-');
    if (slug && !form.tags.includes(slug)) set({ tags: [...form.tags, slug] });
    setTagInput('');
  };

  const submit = async (status?: string) => {
    setBusy(true); setErrors({});
    const payload = {
      ...form,
      status: status ?? form.status,
      previewChars: Number(form.previewChars) || 900,
      boost: Number(form.boost) || 0,
      publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : null,
      categoryId: form.categoryId || null,
    };
    try {
      if (contentId) await api(`/api/admin/content/${contentId}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/api/admin/content', { method: 'POST', body: JSON.stringify(payload) });
      localStorage.removeItem(draftKey);
      push({ kind: 'success', title: contentId ? 'محتوا به‌روزرسانی شد' : 'محتوا ایجاد شد' });
      router.push('/secure-control-area/content');
      router.refresh();
    } catch (e: any) {
      if (e.issues) {
        setErrors(Object.fromEntries(e.issues.map((i: any) => [i.path, i.message])));
        push({ kind: 'error', title: 'خطای اعتبارسنجی', body: e.issues[0]?.message });
      } else push({ kind: 'error', title: 'خطا', body: e.message });
    } finally { setBusy(false); }
  };

  const Err = ({ k }: { k: string }) => errors[k] ? <p className="error-text"><Icon name="warn" size={12} />{errors[k]}</p> : null;

  /* ── Type-specific structured fields ── */
  const listField = (key: string, label: string) => (
    <div>
      <label className="label">{label}</label>
      <textarea className="textarea min-h-[90px]" rows={4}
        value={(form.payload[key] ?? []).join('\n')}
        onChange={(e) => setPayload(key, e.target.value.split('\n').filter(Boolean))}
        placeholder="هر مورد در یک خط" />
    </div>
  );
  const textField = (key: string, label: string, rows = 4) => (
    <div>
      <label className="label">{label}</label>
      <textarea className="textarea" rows={rows} value={form.payload[key] ?? ''} onChange={(e) => setPayload(key, e.target.value)} />
    </div>
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">{contentId ? 'ویرایش محتوا' : 'محتوای جدید'}</h1>
          <p className="mt-1 flex items-center gap-2 text-[12px] text-muted tabular">
            {wordCount.toLocaleString('fa-IR')} کلمه · حدود {Math.max(1, Math.round(wordCount / 200)).toLocaleString('fa-IR')} دقیقه مطالعه
            {autosavedAt && <span className="flex items-center gap-1 text-success"><Icon name="check" size={11} />ذخیره خودکار {autosavedAt}</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => submit('DRAFT')} disabled={busy} className="btn-secondary btn-sm"><Icon name="file" size={13} />ذخیره پیش‌نویس</button>
          <button onClick={() => submit('REVIEW')} disabled={busy} className="btn-secondary btn-sm">ارسال برای بازبینی</button>
          <button onClick={() => submit('PUBLISHED')} disabled={busy} className="btn-primary btn-sm"><Icon name="rocket" size={13} />{busy ? 'در حال ذخیره…' : 'انتشار'}</button>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <div className="card space-y-4 p-5">
            <div>
              <label className="label">عنوان <span className="text-danger">*</span></label>
              <input className="input text-base font-bold" value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  set({ title, ...(contentId ? {} : { slug: form.slug || slugify(title) }) });
                }} placeholder="عنوان محتوا" />
              <Err k="title" />
            </div>
            <div>
              <label className="label">زیرعنوان</label>
              <input className="input" value={form.subtitle} onChange={(e) => set({ subtitle: e.target.value })} />
            </div>
            <div>
              <label className="label">خلاصه <span className="text-danger">*</span></label>
              <textarea className="textarea min-h-[80px]" rows={3} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })}
                placeholder="خلاصه‌ای کوتاه که در کارت‌ها و نتایج جست‌وجو نمایش داده می‌شود" />
              <Err k="excerpt" />
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-1 border-b border-line bg-line/20 p-2">
              {TOOLBAR.map((t, i) => (
                <button key={i} type="button" onClick={() => insert(t.insert[0], t.insert[1])} title={t.label}
                  className={`icon-btn h-8 min-w-8 px-2 text-[12px] ${t.bold ? 'font-black' : ''} ${t.italic ? 'italic' : ''}`}>
                  {t.icon && !t.bold && !t.italic ? <Icon name={t.icon} size={14} /> : t.label}
                </button>
              ))}
            </div>
            <Tabs tabs={[
              {
                id: 'write', label: 'نوشتن', icon: 'edit',
                content: (
                  <textarea ref={bodyRef} value={form.body} onChange={(e) => set({ body: e.target.value })}
                    className="min-h-[460px] w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-7 outline-none"
                    placeholder="متن محتوا با Markdown…" spellCheck={false} />
                ),
              },
              {
                id: 'preview', label: 'پیش‌نمایش', icon: 'eye',
                content: <div className="prose-kavosh min-h-[460px] p-4" dangerouslySetInnerHTML={{ __html: preview.html || '<p class="md-p">چیزی برای نمایش نیست.</p>' }} />,
              },
              {
                id: 'html', label: 'خروجی HTML', icon: 'code',
                content: <pre className="min-h-[460px] overflow-auto p-4 font-mono text-[11px] leading-6 text-muted" dir="ltr">{preview.html}</pre>,
              },
            ]} />
          </div>

          {/* Structured payload by type */}
          {form.type === 'RESEARCH' && (
            <div className="card space-y-4 p-5">
              <h2 className="text-[14px] font-extrabold">بخش‌های ساختاریافته‌ی پژوهش</h2>
              {textField('abstract', 'چکیده', 4)}
              {textField('introduction', 'مقدمه')}
              {textField('methodology', 'روش‌شناسی')}
              {textField('experiments', 'آزمایش‌ها')}
              {textField('results', 'نتایج')}
              {textField('discussion', 'بحث')}
              {textField('conclusion', 'نتیجه‌گیری')}
              {listField('references', 'منابع')}
              {textField('dataset', 'مجموعه‌داده', 2)}
            </div>
          )}

          {form.type === 'PROJECT' && (
            <div className="card space-y-4 p-5">
              <h2 className="text-[14px] font-extrabold">جزئیات پروژه</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">وضعیت</label><input className="input" value={form.payload.status ?? ''} onChange={(e) => setPayload('status', e.target.value)} placeholder="ACTIVE / BETA / ARCHIVED" /></div>
                <div><label className="label">GitHub</label><input className="input" dir="ltr" value={form.payload.github ?? ''} onChange={(e) => setPayload('github', e.target.value)} /></div>
                <div><label className="label">دموی زنده</label><input className="input" dir="ltr" value={form.payload.demo ?? ''} onChange={(e) => setPayload('demo', e.target.value)} /></div>
                <div><label className="label">مستندات</label><input className="input" dir="ltr" value={form.payload.docs ?? ''} onChange={(e) => setPayload('docs', e.target.value)} /></div>
              </div>
              {listField('tech', 'تکنولوژی‌ها')}
              {listField('features', 'ویژگی‌ها')}
              {listField('challenges', 'چالش‌ها')}
              {textField('architecture', 'معماری (بخش‌ها را با ← جدا کنید تا نمودار ساخته شود)', 3)}
            </div>
          )}

          {form.type === 'PROGRAM' && (
            <div className="card space-y-4 p-5">
              <h2 className="text-[14px] font-extrabold">جزئیات برنامه</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">نسخه</label><input className="input" dir="ltr" value={form.payload.version ?? ''} onChange={(e) => setPayload('version', e.target.value)} /></div>
                <div><label className="label">مخزن</label><input className="input" dir="ltr" value={form.payload.repo ?? ''} onChange={(e) => setPayload('repo', e.target.value)} /></div>
              </div>
              {listField('platforms', 'پلتفرم‌ها')}
              {listField('requirements', 'پیش‌نیازهای سیستم')}
              {listField('features', 'ویژگی‌ها')}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div className="card space-y-3.5 p-4">
            <h2 className="text-[13px] font-extrabold">انتشار</h2>
            <div><label className="label">نوع</label>
              <select className="select" value={form.type} onChange={(e) => set({ type: e.target.value })}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div><label className="label">وضعیت</label>
              <select className="select" value={form.status} onChange={(e) => set({ status: e.target.value })}>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div><label className="label">اسلاگ (URL) <span className="text-danger">*</span></label>
              <input className="input font-mono text-[12px]" dir="ltr" value={form.slug} onChange={(e) => set({ slug: e.target.value })} />
              <Err k="slug" />
            </div>
            <div><label className="label">نسخه</label>
              <input className="input font-mono text-[12px]" dir="ltr" value={form.version} onChange={(e) => set({ version: e.target.value })} />
            </div>
            <div><label className="label">زمان‌بندی انتشار</label>
              <input type="datetime-local" className="input text-[12px]" value={form.publishAt ? String(form.publishAt).slice(0, 16) : ''} onChange={(e) => set({ publishAt: e.target.value })} />
              <p className="hint">در صورت تنظیم، محتوا در زمان مقرر خودکار منتشر می‌شود.</p>
            </div>
            <div><label className="label">یادداشت نسخه</label>
              <input className="input text-[12px]" value={form.revisionNote} onChange={(e) => set({ revisionNote: e.target.value })} placeholder="چه چیزی تغییر کرد؟" />
            </div>
          </div>

          <div className="card space-y-3.5 p-4">
            <h2 className="text-[13px] font-extrabold">دسترسی و نمایش</h2>
            <div><label className="label">سطح دسترسی</label>
              <select className="select" value={form.visibility} onChange={(e) => set({ visibility: e.target.value })}>
                <option value="PUBLIC">عمومی</option>
                <option value="AUTHENTICATED">فقط اعضا (با پیش‌نمایش)</option>
              </select>
            </div>
            {form.visibility === 'AUTHENTICATED' && (
              <div><label className="label">طول پیش‌نمایش (کاراکتر)</label>
                <input type="number" className="input" value={form.previewChars} onChange={(e) => set({ previewChars: Number(e.target.value) })} />
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
              <input type="checkbox" className="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} />محتوای منتخب
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
              <input type="checkbox" className="checkbox" checked={form.excluded} onChange={(e) => set({ excluded: e.target.checked })} />حذف از موتور پیشنهاد
            </label>
            <div><label className="label">تقویت (Boost): {Number(form.boost).toLocaleString('fa-IR')}</label>
              <input type="range" min={-5} max={5} step={0.5} value={form.boost} onChange={(e) => set({ boost: Number(e.target.value) })} className="w-full accent-brand-600" />
            </div>
          </div>

          <div className="card space-y-3.5 p-4">
            <h2 className="text-[13px] font-extrabold">دسته‌بندی و برچسب</h2>
            <div><label className="label">دسته‌بندی</label>
              <select className="select" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                <option value="">— بدون دسته —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">برچسب‌ها</label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {form.tags.map((t: string) => (
                  <button key={t} onClick={() => set({ tags: form.tags.filter((x: string) => x !== t) })} className="chip chip-active !py-1 !text-[11px]">
                    {t}<Icon name="close" size={10} />
                  </button>
                ))}
              </div>
              <input className="input text-[12px]" dir="ltr" value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput); } }}
                placeholder="تایپ و Enter" list="tag-suggestions" />
              <datalist id="tag-suggestions">{tags.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</datalist>
            </div>
          </div>

          <div className="card space-y-3.5 p-4">
            <h2 className="text-[13px] font-extrabold">سئو</h2>
            <div><label className="label">Meta Title</label>
              <input className="input text-[12px]" value={form.metaTitle} onChange={(e) => set({ metaTitle: e.target.value })} placeholder={form.title} />
              <p className="hint tabular">{(form.metaTitle || form.title).length} / ۶۰ کاراکتر</p>
            </div>
            <div><label className="label">Meta Description</label>
              <textarea className="textarea min-h-[70px] text-[12px]" rows={3} value={form.metaDescription} onChange={(e) => set({ metaDescription: e.target.value })} placeholder={form.excerpt} />
              <p className="hint tabular">{(form.metaDescription || form.excerpt).length} / ۱۶۰ کاراکتر</p>
            </div>
            <div><label className="label">کلیدواژه‌ها</label>
              <input className="input text-[12px]" value={form.keywords} onChange={(e) => set({ keywords: e.target.value })} placeholder="با ویرگول جدا کنید" />
            </div>
            <div><label className="label">Canonical URL</label>
              <input className="input text-[12px]" dir="ltr" value={form.canonicalUrl} onChange={(e) => set({ canonicalUrl: e.target.value })} />
            </div>
            <div className="rounded-sm border border-line bg-bg p-3">
              <p className="mb-1 text-[10px] text-subtle">پیش‌نمایش گوگل:</p>
              <p className="truncate text-[13px] text-brand-600">{form.metaTitle || form.title || 'عنوان محتوا'}</p>
              <p className="truncate font-mono text-[10px] text-success" dir="ltr">kavosh.dev/{form.type.toLowerCase()}s/{form.slug || 'slug'}</p>
              <p className="line-clamp-2 text-[11px] leading-5 text-muted">{form.metaDescription || form.excerpt || 'توضیحات متا…'}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function slugify(s: string) {
  return s.toLowerCase().trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
}
