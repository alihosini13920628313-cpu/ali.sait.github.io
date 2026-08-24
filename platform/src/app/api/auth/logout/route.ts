import { NextResponse } from 'next/server';
import { destroySession, getCurrentUser } from '@/lib/auth';
import { route } from '@/lib/api';
import { audit } from '@/lib/audit';

export const POST = route(async (req) => {
  const u = await getCurrentUser();
  await destroySession();
  if (u) await audit('auth.logout', { actorId: u.id });
  const accept = req.headers.get('accept') || '';
  if (!accept.includes('application/json')) {
    return NextResponse.redirect(new URL('/', req.url), { status: 303 });
  }
  return NextResponse.json({ ok: true });
});
