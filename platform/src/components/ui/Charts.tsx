'use client';
/** Zero-dependency, accessible, theme-aware SVG charts (line / area / bar / donut / heatmap). */
import { useId, useState } from 'react';

export type Point = { label: string; value: number };

const fmt = (n: number) => n.toLocaleString('fa-IR');

export function AreaChart({ data, height = 200, color = 'var(--brand-500)', label }: { data: Point[]; height?: number; color?: string; label?: string }) {
  const uid = useId();
  const [hover, setHover] = useState<number | null>(null);
  if (!data.length) return <ChartEmpty height={height} />;
  const w = 600, h = height, pad = { t: 12, r: 8, b: 22, l: 8 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => pad.t + (1 - v / max) * (h - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.value)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${h - pad.b} L${x(0)},${h - pad.b} Z`;

  return (
    <figure className="w-full" role="img" aria-label={label || 'نمودار روند'}>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }} preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={`rgb(${color})`} stopOpacity="0.35" />
            <stop offset="100%" stopColor={`rgb(${color})`} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad.l} x2={w - pad.r} y1={pad.t + f * (h - pad.t - pad.b)} y2={pad.t + f * (h - pad.t - pad.b)}
            stroke="rgb(var(--line))" strokeWidth="1" strokeDasharray={f === 1 ? '0' : '3 4'} />
        ))}
        <path d={area} fill={`url(#g${uid})`} />
        <path d={line} fill="none" stroke={`rgb(${color})`} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <g key={i}>
            <rect x={x(i) - 10} y={0} width={20} height={h} fill="transparent" onMouseEnter={() => setHover(i)} />
            {hover === i && (
              <>
                <line x1={x(i)} x2={x(i)} y1={pad.t} y2={h - pad.b} stroke="rgb(var(--brand-500))" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx={x(i)} cy={y(d.value)} r="4.5" fill={`rgb(${color})`} stroke="rgb(var(--surface))" strokeWidth="2" />
              </>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 flex items-center justify-between text-[11px] text-subtle tabular">
        <span>{data[0]?.label}</span>
        <span className="font-semibold text-fg">
          {hover !== null ? `${data[hover].label}: ${fmt(data[hover].value)}` : `بیشینه: ${fmt(max)}`}
        </span>
        <span>{data[data.length - 1]?.label}</span>
      </figcaption>
    </figure>
  );
}

export function BarChart({ data, height = 200, horizontal = false, label }: { data: Point[]; height?: number; horizontal?: boolean; label?: string }) {
  if (!data.length) return <ChartEmpty height={height} />;
  const max = Math.max(1, ...data.map((d) => d.value));

  if (horizontal) {
    return (
      <div className="space-y-2.5" role="img" aria-label={label || 'نمودار میله‌ای'}>
        {data.map((d, i) => (
          <div key={i} className="group">
            <div className="mb-1 flex items-center justify-between gap-3 text-[12px]">
              <span className="min-w-0 truncate text-muted">{d.label}</span>
              <span className="shrink-0 font-semibold tabular">{fmt(d.value)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line/70">
              <div className="h-full rounded-full transition-all duration-700"
                style={{ width: `${(d.value / max) * 100}%`, backgroundImage: 'linear-gradient(90deg, rgb(var(--brand-600)), rgb(var(--accent)))' }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <figure role="img" aria-label={label || 'نمودار میله‌ای'}>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="group relative flex flex-1 flex-col items-center justify-end">
            <span className="absolute -top-6 rounded bg-elevated px-1.5 py-0.5 text-[10px] font-semibold opacity-0 shadow-sm transition-opacity group-hover:opacity-100 tabular">{fmt(d.value)}</span>
            <div className="w-full rounded-t-[4px] transition-all duration-500 hover:opacity-80"
              style={{ height: `${Math.max(3, (d.value / max) * 100)}%`, backgroundImage: 'linear-gradient(180deg, rgb(var(--brand-500)), rgb(var(--brand-600)/.4))' }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 text-[10px] text-subtle">
        {data.map((d, i) => <span key={i} className="flex-1 truncate text-center">{d.label}</span>)}
      </div>
    </figure>
  );
}

export function DonutChart({ data, size = 170, label }: { data: Point[]; size?: number; label?: string }) {
  if (!data.length) return <ChartEmpty height={size} />;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const colors = ['var(--brand-500)', 'var(--accent)', 'var(--success)', 'var(--warning)', 'var(--danger)', 'var(--brand-700)'];
  const r = 52, c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-6" role="img" aria-label={label || 'نمودار دایره‌ای'}>
      <svg viewBox="0 0 140 140" style={{ width: size, height: size }} className="shrink-0 -rotate-90">
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const el = (
            <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={`rgb(${colors[i % colors.length]})`} strokeWidth="16"
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} strokeLinecap="butt">
              <title>{`${d.label}: ${fmt(d.value)}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
      </svg>
      <ul className="flex-1 space-y-2 text-[12px]">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: `rgb(${colors[i % colors.length]})` }} />
            <span className="min-w-0 flex-1 truncate text-muted">{d.label}</span>
            <span className="font-semibold tabular">{Math.round((d.value / total) * 100)}٪</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Heatmap({ data, label }: { data: { day: number; hour: number; value: number }[]; label?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const days = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const grid = new Map(data.map((d) => [`${d.day}-${d.hour}`, d.value]));
  return (
    <div className="overflow-x-auto" role="img" aria-label={label || 'نقشه حرارتی فعالیت'}>
      <div className="min-w-[520px]">
        {days.map((dn, di) => (
          <div key={di} className="mb-1 flex items-center gap-1">
            <span className="w-5 shrink-0 text-[10px] text-subtle">{dn}</span>
            {Array.from({ length: 24 }).map((_, hi) => {
              const v = grid.get(`${di}-${hi}`) ?? 0;
              return (
                <span key={hi} title={`${dn} ساعت ${hi}: ${fmt(v)}`}
                  className="h-3.5 flex-1 rounded-[3px] transition-colors"
                  style={{ background: v ? `rgb(var(--brand-500) / ${0.15 + (v / max) * 0.85})` : 'rgb(var(--line) / .5)' }} />
              );
            })}
          </div>
        ))}
        <div className="mt-1.5 flex justify-between px-6 text-[9px] text-subtle tabular">
          {[0, 6, 12, 18, 23].map((h) => <span key={h}>{h}</span>)}
        </div>
      </div>
    </div>
  );
}

export function StatCard({ icon, label, value, delta, hint }: { icon?: React.ReactNode; label: string; value: string | number; delta?: number; hint?: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium text-muted">{label}</p>
        {icon && <span className="text-brand-600">{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-extrabold tabular">{typeof value === 'number' ? fmt(value) : value}</p>
      <div className="mt-1 flex items-center gap-2">
        {delta !== undefined && (
          <span className={`text-[11px] font-semibold tabular ${delta >= 0 ? 'text-success' : 'text-danger'}`}>
            {delta >= 0 ? '▲' : '▼'} {fmt(Math.abs(delta))}٪
          </span>
        )}
        {hint && <span className="text-[11px] text-subtle">{hint}</span>}
      </div>
    </div>
  );
}

const ChartEmpty = ({ height }: { height: number }) => (
  <div className="grid place-items-center rounded-sm border border-dashed border-line text-xs text-subtle" style={{ height }}>
    داده‌ای برای نمایش وجود ندارد
  </div>
);
