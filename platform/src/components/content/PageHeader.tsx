import { Icon } from '@/components/ui/Icon';

export function PageHeader({ eyebrow, title, description, icon, stats }: {
  eyebrow?: string; title: string; description?: string; icon?: string;
  stats?: { label: string; value: string | number }[];
}) {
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
                <dd className="text-lg font-extrabold tabular">{typeof s.value === 'number' ? s.value.toLocaleString('fa-IR') : s.value}</dd>
                <dt className="text-[11px] text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}
