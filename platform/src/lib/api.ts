import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AuthError } from './auth';
import { RateLimitError } from './ratelimit';

export const json = <T,>(data: T, init?: ResponseInit) => NextResponse.json(data, init);
export const ok = <T,>(data: T) => NextResponse.json({ ok: true, data });
export const fail = (message: string, status = 400, extra?: Record<string, unknown>) =>
  NextResponse.json({ ok: false, error: message, ...extra }, { status });

/** Uniform error boundary for every route handler. Never leaks internals in production. */
export function handleError(e: unknown) {
  if (e instanceof ZodError) {
    return fail('VALIDATION_ERROR', 422, {
      issues: e.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (e instanceof AuthError) return fail(e.message, e.status);
  if (e instanceof RateLimitError)
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED', retryAfter: e.retryAfter },
      { status: 429, headers: { 'Retry-After': String(e.retryAfter) } },
    );
  console.error('[api]', e);
  const msg = process.env.NODE_ENV === 'production' ? 'INTERNAL_ERROR' : String((e as Error)?.message ?? e);
  return fail(msg, 500);
}

export function route(handler: (req: Request, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try {
      return await handler(req, ctx);
    } catch (e) {
      return handleError(e);
    }
  };
}

export const paginate = (searchParams: URLSearchParams, defaultSize = 12) => {
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const size = Math.min(50, Math.max(1, Number(searchParams.get('size') || defaultSize)));
  return { page, size, skip: (page - 1) * size, take: size };
};
