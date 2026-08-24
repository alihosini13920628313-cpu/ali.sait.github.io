'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n/LocaleProvider';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-16">
      <div className="absolute inset-0 aurora" aria-hidden />
      <div className="absolute inset-0 grid-backdrop" aria-hidden />
      <div className="relative w-full max-w-lg text-center animate-fade-up">
        <p className="gradient-text font-mono text-7xl font-black tabular sm:text-8xl">404</p>
        <span className="mx-auto mt-6 grid h-12 w-12 place-items-center rounded-full bg-brand-500/12 text-brand-600"><Icon name="search" size={22} /></span>
        <h1 className="mt-5 text-2xl font-extrabold">{t.notFound.title}</h1>
        <p className="lead mx-auto mt-3 max-w-md">{t.notFound.body}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary"><Icon name="home" size={16} />{t.notFound.home}</Link>
          <Link href="/search/" className="btn-secondary"><Icon name="search" size={16} />{t.common.search}</Link>
        </div>
      </div>
    </div>
  );
}
