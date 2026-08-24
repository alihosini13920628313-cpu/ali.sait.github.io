'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { useI18n, useFormat } from '@/i18n/LocaleProvider';
import type { BaseItem } from '@/lib/content';

const GRADIENTS = [
  'linear-gradient(135deg,#4f46e5,#06b6d4)',
  'linear-gradient(135deg,#7c3aed,#ec4899)',
  'linear-gradient(135deg,#0891b2,#10b981)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
  'linear-gradient(135deg,#3b82f6,#8b5cf6)',
  'linear-gradient(135deg,#14b8a6,#6366f1)',
];
export const gradientFor = (s: string) => GRADIENTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length];

export const KIND_META: Record<string, { icon: string; base: string }> = {
  project: { icon: 'layers', base: '/projects' },
  research: { icon: 'flask', base: '/research' },
  article: { icon: 'book', base: '/articles' },
  program: { icon: 'cpu', base: '/programs' },
  resource: { icon: 'folder', base: '/resources' },
  achievement: { icon: 'star', base: '/achievements' },
};

type Props = {
  item: BaseItem & { technologies?: string[]; status?: string; readingTime?: number; version?: string };
  kind: keyof typeof KIND_META;
  compact?: boolean;
};

export function ContentCard({ item, kind, compact = false }: Props) {
  const { t, pick } = useI18n();
  const { date } = useFormat();
  const meta = KIND_META[kind];
  const href = `${meta.base}/${item.slug}/`;
  const title = pick(item.title);
  const desc = pick(item.description ?? item.subtitle ?? { fa: '', en: '' });

  if (compact) {
    return (
      <Link href={href} className="card card-hover group flex items-start gap-3.5 p-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm text-white" style={{ backgroundImage: gradientFor(item.slug) }}>
          <Icon name={meta.icon} size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 block text-[13.5px] font-bold group-hover:text-brand-600">{title}</span>
          {desc && <span className="mt-0.5 line-clamp-1 block text-[12px] text-muted">{desc}</span>}
        </span>
        {item.draft && <span className="badge-warning shrink-0">{t.common.draft}</span>}
      </Link>
    );
  }

  return (
    <article className="card card-hover group flex flex-col overflow-hidden">
      <Link href={href} className="relative block aspect-[16/9] overflow-hidden" tabIndex={-1} aria-hidden="true">
        <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" style={{ backgroundImage: gradientFor(item.slug) }} />
        <span className="absolute inset-0 opacity-25"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #fff 0, transparent 45%), radial-gradient(circle at 80% 70%, #fff 0, transparent 40%)' }} />
        <span className="absolute inset-0 grid place-items-center text-white/85"><Icon name={meta.icon} size={38} /></span>
        {item.draft && (
          <span className="absolute end-3 top-3 badge bg-black/50 text-white backdrop-blur-sm">{t.common.draft}</span>
        )}
        {item.category && (
          <span className="absolute start-3 top-3 badge bg-black/45 text-white backdrop-blur-sm">{item.category}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-bold leading-7">
          <Link href={href} className="line-clamp-2 transition-colors hover:text-brand-600">{title}</Link>
        </h3>
        {item.subtitle && pick(item.subtitle) && (
          <p className="mt-1 line-clamp-1 text-[12px] text-subtle">{pick(item.subtitle)}</p>
        )}
        <p className="mt-2 line-clamp-2 flex-1 text-[13px] leading-7 text-muted">
          {desc || <span className="text-subtle">{t.project.noDetails}</span>}
        </p>

        {!!item.technologies?.length && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.technologies.slice(0, 4).map((tech) => (
              <span key={tech} className="rounded-full bg-line/60 px-2 py-0.5 font-mono text-[10px] text-muted" dir="ltr">{tech}</span>
            ))}
          </div>
        )}
        {!item.technologies?.length && !!item.tags?.length && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-full bg-line/60 px-2 py-0.5 text-[10px] text-muted">{tag}</span>
            ))}
          </div>
        )}

        <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3 text-[11px] text-subtle">
          <span className="flex items-center gap-3 tabular">
            {item.status && <span className="badge-muted">{item.status}</span>}
            {item.date && <span className="flex items-center gap-1"><Icon name="clock" size={11} />{date(item.date)}</span>}
            {item.readingTime ? <span className="flex items-center gap-1"><Icon name="book" size={11} />{item.readingTime} {t.common.minutes}</span> : null}
          </span>
          <Link href={href} className="flex items-center gap-1 font-semibold text-brand-600 transition-all hover:gap-1.5">
            {t.common.readMore}<Icon name="arrow" size={13} className="flip-x" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SectionHeader({ eyebrow, title, description, href, hrefLabel }: {
  eyebrow?: string; title: string; description?: string; href?: string; hrefLabel?: string;
}) {
  const { t } = useI18n();
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-xl font-extrabold sm:text-2xl">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="btn-secondary btn-sm">
          {hrefLabel ?? t.common.viewAll}<Icon name="arrow" size={14} className="flip-x" />
        </Link>
      )}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, icon, stats }: {
  eyebrow?: string; title: string; description?: string; icon?: string;
  stats?: { label: string; value: string | number }[];
}) {
  const { num } = useFormat();
  return (
    <header className="relative overflow-hidden border-b border-line">
      <div className="absolute inset-0 aurora" aria-hidden />
      <div className="container-page relative py-12 sm:py-16">
        <div className="flex items-start gap-4">
          {icon && (
            <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-md text-white sm:grid"
              style={{ backgroundImage: 'linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--accent)))' }}>
              <Icon name={icon} size={22} />
            </span>
          )}
          <div>
            {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
            <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
            {description && <p className="lead mt-3 max-w-2xl text-pretty">{description}</p>}
          </div>
        </div>
        {!!stats?.length && (
          <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3">
            {stats.map((s) => (
              <div key={s.label}>
                <dd className="text-lg font-extrabold tabular">{typeof s.value === 'number' ? num(s.value) : s.value}</dd>
                <dt className="text-[11px] text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}

export function EmptySection({ icon = 'folder', message, hint }: { icon?: string; message: string; hint?: string }) {
  const { t } = useI18n();
  return (
    <div className="empty-state">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-line/50 text-subtle"><Icon name={icon} size={22} /></span>
      <p className="font-semibold">{message}</p>
      <p className="max-w-md text-[13px] leading-7 text-muted">{hint ?? t.empty.hint}</p>
      <p className="font-mono text-[11px] text-subtle" dir="ltr">{t.empty.dataHint}</p>
    </div>
  );
}
