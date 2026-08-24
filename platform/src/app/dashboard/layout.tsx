import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Icon } from '@/components/ui/Icon';
import { DashboardNav } from '@/components/dashboard/DashboardNav';

export const metadata = { title: 'پنل کاربری', robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard');

  return (
    <div className="container-page py-8">
      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="card mb-4 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-black text-white"
                style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
                {user.name.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-bold">{user.name}</p>
                <p className="truncate text-[11px] text-subtle" dir="ltr">@{user.username}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {user.roles.map((r) => <span key={r} className="badge-brand">{r}</span>)}
              {!user.emailVerified && <span className="badge-warning"><Icon name="warn" size={9} />ایمیل تأیید نشده</span>}
            </div>
          </div>
          <DashboardNav isAdmin={user.roles.includes('ADMIN')} />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
