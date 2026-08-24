import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

export function ErrorPage({ code, title, message, icon = 'warn', actions }: {
  code: string | number; title: string; message: string; icon?: string; actions?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-16">
      <div className="absolute inset-0 aurora" aria-hidden />
      <div className="absolute inset-0 grid-backdrop" aria-hidden />
      <div className="relative w-full max-w-lg text-center animate-fade-up">
        <p className="gradient-text font-mono text-7xl font-black tabular sm:text-8xl">{code}</p>
        <span className="mx-auto mt-6 grid h-12 w-12 place-items-center rounded-full bg-brand-500/12 text-brand-600"><Icon name={icon} size={22} /></span>
        <h1 className="mt-5 text-2xl font-extrabold">{title}</h1>
        <p className="lead mx-auto mt-3 max-w-md">{message}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {actions ?? (
            <>
              <Link href="/" className="btn-primary"><Icon name="home" size={16} />بازگشت به خانه</Link>
              <Link href="/search" className="btn-secondary"><Icon name="search" size={16} />جست‌وجو</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
