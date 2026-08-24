'use client';

/** Fetch wrapper that automatically attaches the CSRF double-submit token. */
export async function api<T = any>(url: string, init: RequestInit = {}): Promise<T> {
  const csrf = document.cookie.split('; ').find((c) => c.startsWith('kavosh_csrf='))?.split('=')[1] ?? '';
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': decodeURIComponent(csrf),
      ...(init.headers || {}),
    },
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    const err = new Error(data?.error || `HTTP ${res.status}`) as Error & { status: number; issues?: any[] };
    err.status = res.status;
    err.issues = data?.issues;
    throw err;
  }
  return (data?.data ?? data) as T;
}

export const fa = (n: number) => n.toLocaleString('fa-IR');
export const faDate = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
