import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser, type SessionUser } from './auth';

/** Page-level guard: redirects to login instead of throwing a 401 (better UX than an error page). */
export async function requirePageUser(next = '/dashboard'): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requirePagePermission(permission: string, next = '/secure-control-area'): Promise<SessionUser> {
  const user = await requirePageUser(next);
  if (!user.roles.includes('ADMIN') && !(user.permissions.includes('admin.access') && user.permissions.includes(permission))) {
    redirect('/403');
  }
  return user;
}
