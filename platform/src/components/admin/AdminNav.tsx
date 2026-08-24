'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';

const BASE = '/secure-control-area';
const GROUPS = [
  {
    title: 'مدیریت', items: [
      { href: BASE, icon: 'chart', label: 'داشبورد', perm: 'admin.access' },
      { href: `${BASE}/content`, icon: 'file', label: 'محتوا', perm: 'content.read' },
      { href: `${BASE}/content/new`, icon: 'plus', label: 'محتوای جدید', perm: 'content.create' },
      { href: `${BASE}/taxonomy`, icon: 'tag', label: 'دسته‌ها و برچسب‌ها', perm: 'taxonomy.manage' },
      { href: `${BASE}/files`, icon: 'folder', label: 'فایل‌ها', perm: 'files.upload' },
    ],
  },
  {
    title: 'هوشمندسازی', items: [
      { href: `${BASE}/ai`, icon: 'sparkles', label: 'دستیار و پایگاه دانش', perm: 'ai.manage' },
      { href: `${BASE}/recommendations`, icon: 'rocket', label: 'موتور پیشنهاد', perm: 'reco.manage' },
    ],
  },
  {
    title: 'سیستم', items: [
      { href: `${BASE}/users`, icon: 'users', label: 'کاربران', perm: 'users.read' },
      { href: `${BASE}/messages`, icon: 'mail', label: 'پیام‌ها', perm: 'admin.access' },
      { href: `${BASE}/logs`, icon: 'list', label: 'لاگ حسابرسی', perm: 'admin.access' },
      { href: `${BASE}/backup`, icon: 'database', label: 'پشتیبان‌گیری', perm: 'backup.manage' },
    ],
  },
];

export function AdminNav({ permissions, roles }: { permissions: string[]; roles: string[] }) {
  const pathname = usePathname();
  const can = (p: string) => roles.includes('ADMIN') || permissions.includes(p);

  return (
    <nav aria-label="ناوبری مدیریت" className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
      {GROUPS.map((g) => {
        const items = g.items.filter((i) => can(i.perm));
        if (!items.length) return null;
        return (
          <div key={g.title}>
            <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-subtle">{g.title}</p>
            <div className="space-y-0.5">
              {items.map((i) => {
                const active = pathname === i.href;
                return (
                  <Link key={i.href} href={i.href} aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 rounded-sm px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                      active ? 'bg-brand-500/12 text-brand-600' : 'text-muted hover:bg-line/40 hover:text-fg'}`}>
                    <Icon name={i.icon} size={14} />{i.label}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
