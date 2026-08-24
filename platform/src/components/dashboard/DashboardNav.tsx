'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';

const ITEMS = [
  { href: '/dashboard', icon: 'grid', label: 'نمای کلی' },
  { href: '/dashboard/recommended', icon: 'sparkles', label: 'پیشنهاد برای شما' },
  { href: '/dashboard/bookmarks', icon: 'bookmark', label: 'ذخیره‌شده‌ها' },
  { href: '/dashboard/history', icon: 'history', label: 'تاریخچه مطالعه' },
  { href: '/dashboard/downloads', icon: 'download', label: 'دانلودهای من' },
  { href: '/dashboard/interests', icon: 'tag', label: 'علاقه‌مندی‌ها' },
  { href: '/dashboard/notifications', icon: 'bell', label: 'اعلان‌ها' },
  { href: '/dashboard/settings', icon: 'settings', label: 'تنظیمات حساب' },
];

export function DashboardNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="ناوبری پنل کاربری" className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map((i) => {
        const active = pathname === i.href;
        return (
          <Link key={i.href} href={i.href} aria-current={active ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-sm px-3 py-2.5 text-[13px] font-semibold transition-colors ${
              active ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:bg-line/40 hover:text-fg'}`}>
            <Icon name={i.icon} size={15} />{i.label}
          </Link>
        );
      })}
      {isAdmin && (
        <Link href="/secure-control-area" className="mt-2 flex shrink-0 items-center gap-2.5 rounded-sm border border-brand-500/40 px-3 py-2.5 text-[13px] font-semibold text-brand-600">
          <Icon name="shield" size={15} />پنل مدیریت
        </Link>
      )}
      <form action="/api/auth/logout" method="post" className="lg:mt-2">
        <button className="flex w-full shrink-0 items-center gap-2.5 rounded-sm px-3 py-2.5 text-[13px] font-semibold text-danger hover:bg-danger/8">
          <Icon name="logout" size={15} />خروج
        </button>
      </form>
    </nav>
  );
}
