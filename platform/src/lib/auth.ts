import 'server-only';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { SignJWT, jwtVerify } from 'jose';
import { prisma } from './db';
import { env } from './env';
import { hashIp, randomToken, sha256, timingSafeEqualStr } from './crypto';

const SESSION_COOKIE = '__Host-kavosh_session';
const SESSION_COOKIE_DEV = 'kavosh_session';
const CSRF_COOKIE = 'kavosh_csrf';
const SESSION_DAYS = 7;

export const sessionCookieName = () => (env.isProd ? SESSION_COOKIE : SESSION_COOKIE_DEV);
const key = () => new TextEncoder().encode(env.AUTH_SECRET);

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  roles: string[];
  permissions: string[];
  emailVerified: boolean;
  locale: string;
};

/* ───────────────────────── session issue / revoke ───────────────────────── */

export async function createSession(userId: string) {
  const raw = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  const h = await headers();
  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(raw),
      expiresAt,
      userAgent: (h.get('user-agent') || '').slice(0, 250),
      ipHash: hashIp(h.get('x-forwarded-for')?.split(',')[0]?.trim()),
    },
  });
  const jwt = await new SignJWT({ sid: sha256(raw), uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());

  const c = await cookies();
  c.set(sessionCookieName(), jwt, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
  c.set(CSRF_COOKIE, randomToken(16), {
    httpOnly: false,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
  return { raw, expiresAt };
}

export async function destroySession() {
  const c = await cookies();
  const token = c.get(sessionCookieName())?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, key());
      await prisma.session.updateMany({
        where: { tokenHash: String(payload.sid) },
        data: { revokedAt: new Date() },
      });
    } catch {
      /* invalid token — nothing to revoke */
    }
  }
  c.delete(sessionCookieName());
  c.delete(CSRF_COOKIE);
}

export async function revokeAllSessions(userId: string) {
  await prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
}

/* ───────────────────────── current user ───────────────────────── */

/** Per-request memoized: React cache() dedupes within one request only (no cross-request leaks). */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<SessionUser | null> {
  const c = await cookies();
  const token = c.get(sessionCookieName())?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, key());
    const session = await prisma.session.findUnique({
      where: { tokenHash: String(payload.sid) },
      include: {
        user: {
          include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
        },
      },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date() || !session.user.isActive) return null;

    const roles = session.user.roles.map((r) => r.role.name);
    const permissions = Array.from(
      new Set(session.user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.name))),
    );
    const user: SessionUser = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      username: session.user.username,
      avatarUrl: session.user.avatarUrl,
      roles,
      permissions,
      emailVerified: !!session.user.emailVerified,
      locale: session.user.locale,
    };
    return user;
  } catch {
    return null;
  }
});

/* ───────────────────────── CSRF (double-submit cookie) ───────────────────────── */

export async function assertCsrf(request: Request) {
  const method = request.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return;
  const c = await cookies();
  const cookieToken = c.get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get('x-csrf-token');
  if (!cookieToken || !headerToken || !timingSafeEqualStr(cookieToken, headerToken)) {
    throw new AuthError('CSRF token invalid', 403);
  }
  // Origin check as a second layer
  const origin = request.headers.get('origin');
  if (origin) {
    const host = request.headers.get('host');
    try {
      if (new URL(origin).host !== host) throw new AuthError('Bad origin', 403);
    } catch {
      throw new AuthError('Bad origin', 403);
    }
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/* ───────────────────────── guards ───────────────────────── */

export async function requireUser(): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) throw new AuthError('Authentication required', 401);
  return u;
}

export async function requirePermission(permission: string): Promise<SessionUser> {
  const u = await requireUser();
  if (!u.permissions.includes(permission) && !u.roles.includes('ADMIN')) {
    throw new AuthError('Forbidden', 403);
  }
  return u;
}

export async function requireRole(...roles: string[]): Promise<SessionUser> {
  const u = await requireUser();
  if (!roles.some((r) => u.roles.includes(r))) throw new AuthError('Forbidden', 403);
  return u;
}

/** Admin-area guard: staff membership AND the specific capability. Used by every /api/admin route. */
export async function requireAdminPermission(permission: string): Promise<SessionUser> {
  const u = await requireUser();
  const isAdminRole = u.roles.includes('ADMIN');
  const hasAdminArea = isAdminRole || u.permissions.includes('admin.access');
  const hasCapability = isAdminRole || u.permissions.includes(permission);
  if (!hasAdminArea || !hasCapability) throw new AuthError('Forbidden', 403);
  return u;
}

export const isAdmin = (u: SessionUser | null) => !!u && u.roles.includes('ADMIN');
export const isStaff = (u: SessionUser | null) =>
  !!u && (u.roles.includes('ADMIN') || u.roles.includes('EDITOR') || u.roles.includes('AUTHOR'));

/* ───────────────────────── brute-force protection ───────────────────────── */

export async function registerFailedLogin(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const failed = user.failedLogins + 1;
  const lockedUntil = failed >= 5 ? new Date(Date.now() + Math.min(2 ** (failed - 5), 60) * 60_000) : null;
  await prisma.user.update({ where: { id: user.id }, data: { failedLogins: failed, lockedUntil } });
}

export async function clearFailedLogins(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
}
