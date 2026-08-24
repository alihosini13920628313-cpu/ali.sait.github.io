'use client';
import Link from 'next/link';
import { useState, useId } from 'react';
import { Icon } from './Icon';

/* ── Tabs ─────────────────────────────────────────────── */
export function Tabs({ tabs, initial = 0 }: { tabs: { id: string; label: string; icon?: string; content: React.ReactNode }[]; initial?: number }) {
  const [active, setActive] = useState(initial);
  const uid = useId();
  return (
    <div>
      <div role="tablist" className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-line" aria-label="بخش‌ها">
        {tabs.map((t, i) => (
          <button key={t.id} role="tab" id={`${uid}-t${i}`} aria-selected={active === i} aria-controls={`${uid}-p${i}`}
            onClick={() => setActive(i)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              active === i ? 'border-brand-500 text-brand-600' : 'border-transparent text-muted hover:text-fg'}`}>
            {t.icon && <Icon name={t.icon} size={15} />}{t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`${uid}-p${i}`} aria-labelledby={`${uid}-t${i}`} hidden={active !== i} className="animate-fade-up">
          {active === i && t.content}
        </div>
      ))}
    </div>
  );
}

/* ── Accordion ────────────────────────────────────────── */
export function Accordion({ items }: { items: { q: string; a: React.ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line rounded-md border border-line">
      {items.map((it, i) => (
        <div key={i}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start text-sm font-semibold hover:bg-line/20">
            {it.q}
            <Icon name="chevron" size={16} className={`shrink-0 text-subtle transition-transform ${open === i ? 'rotate-90' : ''}`} />
          </button>
          {open === i && <div className="px-4 pb-4 text-sm leading-7 text-muted animate-fade-up">{it.a}</div>}
        </div>
      ))}
    </div>
  );
}
