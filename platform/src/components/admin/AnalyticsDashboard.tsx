'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { AreaChart, BarChart, DonutChart, Heatmap, StatCard } from '@/components/ui/Charts';
import { api } from '@/lib/client';
import { contentHref, typeLabel } from '@/lib/format';

export function AnalyticsDashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api(`/api/admin/analytics?days=${days}`).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [days]);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-24" />)}</div>
        <div className="skeleton h-64" />
      </div>
    );
  }
  if (!data) return <p className="text-danger">خطا در بارگذاری داده‌های تحلیلی.</p>;

  const k = data.kpis;

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">داشبورد تحلیلی</h1>
          <p className="mt-1 text-[13px] text-muted">نمای کلی رشد، تعامل و عملکرد محتوا.</p>
        </div>
        <div className="flex gap-1 rounded-sm border border-line p-1">
          {[7, 30, 90].map((d) => (
            <button key={d} onClick={() => setDays(d)}
              className={`rounded-xs px-3 py-1 text-[12px] font-semibold tabular ${days === d ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:text-fg'}`}>
              {d.toLocaleString('fa-IR')} روز
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<Icon name="users" size={16} />} label="کل کاربران" value={k.totalUsers} delta={k.newUsersDelta} hint={`${k.newUsers.toLocaleString('fa-IR')} کاربر جدید`} />
        <StatCard icon={<Icon name="eye" size={16} />} label="بازدید در بازه" value={k.viewsInRange} delta={k.viewsDelta} />
        <StatCard icon={<Icon name="user" size={16} />} label="کاربران فعال" value={k.activeUsers} hint="۳۰ روز اخیر" />
        <StatCard icon={<Icon name="globe" size={16} />} label="بازدیدکننده یکتا" value={k.uniqueVisitors} />
        <StatCard icon={<Icon name="download" size={16} />} label="دانلودها" value={k.downloads} delta={k.downloadsDelta} />
        <StatCard icon={<Icon name="sparkles" size={16} />} label="پرسش‌های AI" value={k.aiQueries} />
        <StatCard icon={<Icon name="clock" size={16} />} label="میانگین زمان مطالعه" value={`${Math.round(k.avgReadSeconds / 60).toLocaleString('fa-IR')} دقیقه`} hint={`${k.avgProgress}٪ پیشرفت`} />
        <StatCard icon={<Icon name="chart" size={16} />} label="نرخ پرش" value={`${k.bounceRate.toLocaleString('fa-IR')}٪`} />
      </div>

      <div className="card p-5">
        <h2 className="mb-4 text-[14px] font-extrabold">روند بازدید</h2>
        <AreaChart data={data.series} height={220} label="روند بازدید روزانه" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">محبوب‌ترین محتوا</h2>
          <ol className="space-y-2.5">
            {data.popularContent.map((c: any, i: number) => (
              <li key={c.id} className="flex items-center gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-brand-500/12 text-[11px] font-bold text-brand-600 tabular">{(i + 1).toLocaleString('fa-IR')}</span>
                <Link href={contentHref(c.type, c.slug)} className="min-w-0 flex-1 truncate text-[12.5px] font-semibold hover:text-brand-600">{c.title}</Link>
                <span className="shrink-0 text-[11px] tabular text-subtle">{c.views.toLocaleString('fa-IR')}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">توزیع محتوا</h2>
          <DonutChart data={data.contentCount.map((c: any) => ({ label: typeLabel[c.label]?.fa ?? c.label, value: c.value }))} />
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">بازدید بر اساس دسته‌بندی</h2>
          <BarChart data={data.categoryStats} horizontal label="بازدید دسته‌ها" />
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">برچسب‌های پرکاربرد</h2>
          <BarChart data={data.topTags} horizontal label="برچسب‌ها" />
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">جست‌وجوهای پرتکرار</h2>
          {data.searchTrends.length ? (
            <BarChart data={data.searchTrends.map((s: any) => ({ label: s.query, value: s.count }))} horizontal label="جست‌وجوها" />
          ) : <p className="text-[13px] text-muted">داده‌ای ثبت نشده است.</p>}
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">دستگاه کاربران</h2>
          <DonutChart data={data.devices} />
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">پرطرفدارترین دانلودها</h2>
          <BarChart data={data.popularDownloads.map((d: any) => ({ label: d.title, value: d.downloadCount }))} horizontal label="دانلودها" />
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-[14px] font-extrabold">فعال‌ترین کاربران</h2>
          <ul className="space-y-2.5">
            {data.activeUsersList.map((u: any) => (
              <li key={u.id} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-500/12 text-[11px] font-bold text-brand-600">{u.name.charAt(0)}</span>
                <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{u.name}</span>
                <span className="shrink-0 text-[11px] tabular text-subtle">{u._count.views.toLocaleString('fa-IR')} بازدید</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 text-[14px] font-extrabold">نقشه حرارتی فعالیت (روز × ساعت)</h2>
        <Heatmap data={data.heatmap} />
      </div>
    </div>
  );
}
