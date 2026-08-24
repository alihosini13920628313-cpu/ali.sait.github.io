'use client';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n/LocaleProvider';

export function BackToTop() {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!show) return null;
  return (
    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-5 end-5 z-40 grid h-10 w-10 place-items-center rounded-full border border-line bg-elevated text-muted shadow-md transition-colors hover:text-brand-600 animate-fade-up"
      aria-label={t.common.backToTop} title={t.common.backToTop}>
      <Icon name="chevron" size={16} className="-rotate-90" />
    </button>
  );
}
