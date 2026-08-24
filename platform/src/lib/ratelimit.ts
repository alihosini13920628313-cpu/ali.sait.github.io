import { prisma } from './db';
import { hashIp } from './crypto';
import { headers } from 'next/headers';

export async function clientIpHash() {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || '0.0.0.0';
  return hashIp(ip)!;
}

/** Fixed-window rate limiter backed by the DB (swap for Redis in production: see docs/DEPLOYMENT.md). */
export async function rateLimit(bucket: string, limit: number, windowSec: number, identity?: string) {
  const id = identity ?? (await clientIpHash());
  const key = `${bucket}:${id}`;
  const now = new Date();
  const existing = await prisma.rateLimit.findUnique({ where: { key } });

  if (!existing || existing.windowEnd < now) {
    await prisma.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, windowEnd: new Date(now.getTime() + windowSec * 1000) },
      update: { count: 1, windowEnd: new Date(now.getTime() + windowSec * 1000) },
    });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  if (existing.count >= limit) {
    return { ok: false, remaining: 0, retryAfter: Math.ceil((existing.windowEnd.getTime() - now.getTime()) / 1000) };
  }
  await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return { ok: true, remaining: limit - existing.count - 1, retryAfter: 0 };
}

export class RateLimitError extends Error {
  retryAfter: number;
  status = 429;
  constructor(retryAfter: number) {
    super('Too many requests');
    this.retryAfter = retryAfter;
  }
}

export async function enforceRateLimit(bucket: string, limit: number, windowSec: number, identity?: string) {
  const r = await rateLimit(bucket, limit, windowSec, identity);
  if (!r.ok) throw new RateLimitError(r.retryAfter);
  return r;
}
