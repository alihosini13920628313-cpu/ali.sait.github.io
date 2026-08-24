import Link from 'next/link';
import { Icon } from './Icon';

/* ── Breadcrumbs ──────────────────────────────────────── */
export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="مسیر" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <Icon name="chevron" size={12} className="flip-x text-subtle" />}
          {it.href ? <Link href={it.href} className="hover:text-brand-600">{it.label}</Link> : <span className="font-medium text-fg">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/* ── Pagination ───────────────────────────────────────── */
export function Pagination({ page, pages, basePath, params = {} }: { page: number; pages: number; basePath: string; params?: Record<string, string | undefined> }) {
  const makeHref = (p: number) => {
    const sp = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    sp.set('page', String(p));
    return `${basePath}?${sp.toString()}`;
  };
  if (pages <= 1) return null;
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav aria-label="صفحه‌بندی" className="mt-8 flex items-center justify-center gap-1.5">
      <Link href={makeHref(Math.max(1, page - 1))} aria-disabled={page === 1}
        className={`icon-btn border border-line ${page === 1 ? 'pointer-events-none opacity-40' : ''}`} aria-label="قبلی">
        <Icon name="chevron" size={16} className="rotate-180 flip-x" />
      </Link>
      {nums.map((n, i) =>
        n === '…' ? <span key={i} className="px-1.5 text-subtle">…</span> : (
          <Link key={i} href={makeHref(n)} aria-current={n === page ? 'page' : undefined}
            className={`inline-flex h-9 min-w-9 items-center justify-center rounded-sm border px-2 text-sm font-medium tabular transition-colors ${
              n === page ? 'border-brand-500 bg-brand-500 text-white' : 'border-line text-muted hover:border-brand-400 hover:text-fg'}`}>
            {n.toLocaleString('fa-IR')}
          </Link>
        ),
      )}
      <Link href={makeHref(Math.min(pages, page + 1))} aria-disabled={page === pages}
        className={`icon-btn border border-line ${page === pages ? 'pointer-events-none opacity-40' : ''}`} aria-label="بعدی">
        <Icon name="chevron" size={16} className="flip-x" />
      </Link>
    </nav>
  );
}

/* ── Empty state ──────────────────────────────────────── */
export function EmptyState({ icon = 'folder', title, body, action }: { icon?: string; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-line/50 text-subtle"><Icon name={icon} size={22} /></span>
      <p className="font-semibold">{title}</p>
      {body && <p className="max-w-sm text-sm leading-7 text-muted">{body}</p>}
      {action}
    </div>
  );
}

/* ── Skeletons ────────────────────────────────────────── */
export const SkeletonCard = () => (
  <div className="card p-4">
    <div className="skeleton mb-3 h-36 w-full rounded-sm" />
    <div className="skeleton mb-2 h-3.5 w-3/4" />
    <div className="skeleton mb-2 h-3 w-full" />
    <div className="skeleton h-3 w-2/3" />
  </div>
);
export const SkeletonGrid = ({ n = 6 }: { n?: number }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: n }).map((_, i) => <SkeletonCard key={i} />)}</div>
);
