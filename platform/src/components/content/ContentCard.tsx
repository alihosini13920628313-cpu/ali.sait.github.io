import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { compact, contentHref, dateShort, typeLabel } from '@/lib/format';

export type CardContent = {
  id: string;
  type: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl?: string | null;
  category?: string | null;
  tags?: string[];
  readingTime?: number;
  views?: number;
  publishedAt?: Date | string | null;
  visibility?: string;
  version?: string;
  reason?: string;
};

const gradients = [
  'linear-gradient(135deg,#4f46e5,#06b6d4)',
  'linear-gradient(135deg,#7c3aed,#ec4899)',
  'linear-gradient(135deg,#0891b2,#10b981)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
  'linear-gradient(135deg,#3b82f6,#8b5cf6)',
  'linear-gradient(135deg,#14b8a6,#6366f1)',
];
const gradientFor = (s: string) => gradients[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % gradients.length];

export function ContentCard({ item, compactMode = false }: { item: CardContent; compactMode?: boolean }) {
  const t = typeLabel[item.type] ?? typeLabel.ARTICLE;
  const href = contentHref(item.type, item.slug);

  if (compactMode) {
    return (
      <Link href={href} className="card card-hover group flex items-start gap-3.5 p-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-white" style={{ backgroundImage: gradientFor(item.slug) }}>
          <Icon name={t.icon} size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="mb-1 flex items-center gap-2 text-[10px] font-bold text-brand-600">{t.fa}
            {item.category && <span className="text-subtle">· {item.category}</span>}
          </span>
          <span className="line-clamp-2 block text-[13.5px] font-bold leading-6 group-hover:text-brand-600">{item.title}</span>
          <span className="mt-1.5 flex items-center gap-3 text-[11px] text-subtle tabular">
            {!!item.readingTime && <span className="flex items-center gap-1"><Icon name="clock" size={11} />{item.readingTime} دقیقه</span>}
            {item.views !== undefined && <span className="flex items-center gap-1"><Icon name="eye" size={11} />{compact(item.views)}</span>}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <article className="card card-hover group flex flex-col overflow-hidden">
      <Link href={href} className="relative block aspect-[16/9] overflow-hidden" aria-hidden="true" tabIndex={-1}>
        <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" style={{ backgroundImage: gradientFor(item.slug) }} />
        <span className="absolute inset-0 opacity-25"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #fff 0, transparent 45%), radial-gradient(circle at 80% 70%, #fff 0, transparent 40%)' }} />
        <span className="absolute inset-0 grid place-items-center text-white/85"><Icon name={t.icon} size={40} /></span>
        <span className="absolute start-3 top-3 flex gap-1.5">
          <span className="badge bg-black/45 text-white backdrop-blur-sm">{t.fa}</span>
          {item.visibility === 'AUTHENTICATED' && (
            <span className="badge bg-black/45 text-white backdrop-blur-sm"><Icon name="lock" size={10} /> اعضا</span>
          )}
        </span>
        {item.version && <span className="absolute end-3 top-3 badge bg-black/45 font-mono text-white backdrop-blur-sm">{item.version}</span>}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {item.reason && (
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-accent"><Icon name="sparkles" size={12} />{item.reason}</p>
        )}
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-subtle">
          {item.category && <span className="font-semibold text-brand-600">{item.category}</span>}
          {item.publishedAt && <span>· {dateShort(item.publishedAt)}</span>}
        </div>
        <h3 className="mb-2 text-[15px] font-bold leading-7">
          <Link href={href} className="line-clamp-2 transition-colors hover:text-brand-600">{item.title}</Link>
        </h3>
        <p className="line-clamp-2 flex-1 text-[13px] leading-7 text-muted">{item.excerpt}</p>

        {!!item.tags?.length && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-full bg-line/60 px-2 py-0.5 text-[10px] font-medium text-muted">{tag}</span>
            ))}
          </div>
        )}

        <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3 text-[11px] text-subtle tabular">
          <span className="flex items-center gap-3">
            {!!item.readingTime && <span className="flex items-center gap-1"><Icon name="clock" size={12} />{item.readingTime} دقیقه</span>}
            {item.views !== undefined && <span className="flex items-center gap-1"><Icon name="eye" size={12} />{compact(item.views)}</span>}
          </span>
          <Link href={href} className="flex items-center gap-1 font-semibold text-brand-600 hover:gap-1.5 transition-all">
            مطالعه<Icon name="arrow" size={13} className="flip-x" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SectionHeader({ eyebrow, title, description, href, hrefLabel = 'مشاهده همه' }: {
  eyebrow?: string; title: string; description?: string; href?: string; hrefLabel?: string;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-xl font-extrabold sm:text-2xl">{title}</h2>
        {description && <p className="mt-2 max-w-xl text-sm leading-7 text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="btn-secondary btn-sm">
          {hrefLabel}<Icon name="arrow" size={14} className="flip-x" />
        </Link>
      )}
    </div>
  );
}
