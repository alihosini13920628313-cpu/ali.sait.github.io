import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { Icon } from '@/components/ui/Icon';
import { AdminNav } from '@/components/admin/AdminNav';
import { audit } from '@/lib/audit';

export const metadata = { title: 'پنل مدیریت', robots: { index: false, follow: false, nocache: true } };

/**
 * Defence in depth: the obscure URL is only the first layer.
 * Every admin page re-checks the session AND the permission server-side,
 * and every admin API route repeats the check independently.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/secure-control-area');
  if (!user.permissions.includes('admin.access') && !user.roles.includes('ADMIN')) {
    await audit('admin.access_denied', { actorId: user.id });
    redirect('/403');
  }
  await audit('admin.access', { actorId: user.id });

  return (
    <div className="min-h-[calc(100dvh-4rem)]">
      <div className="border-b border-line bg-surface">
        <div className="container-page flex h-14 items-center gap-3">
          <span className="flex items-center gap-2 text-[13px] font-extrabold">
            <Icon name="shield" size={16} className="text-brand-600" />پنل مدیریت کاوش
          </span>
          <span className="badge-danger">ناحیه محافظت‌شده</span>
          <div className="ms-auto flex items-center gap-2 text-[12px] text-muted">
            <span className="hidden sm:inline">{user.name}</span>
            <span className="badge-brand">{user.roles[0]}</span>
            <Link href="/" className="btn-ghost btn-sm"><Icon name="external" size={13} />مشاهده سایت</Link>
          </div>
        </div>
      </div>

      <div className="container-page py-7">
        <div className="grid gap-7 lg:grid-cols-[220px_minmax(0,1fr)]">
          <AdminNav permissions={user.permissions} roles={user.roles} />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
