'use client';
/**
 * Bilingual (fa/en) context with genuine RTL/LTR switching.
 * The choice is persisted in localStorage and applied to <html lang> and <html dir>,
 * so every logical CSS property (ps-, pe-, ms-, me-, start-, end-) flips automatically.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dictionaries, type Dictionary } from './dictionaries';

export type Locale = 'fa' | 'en';
export const locales: Locale[] = ['fa', 'en'];
export const defaultLocale: Locale = 'fa';
export const dirOf = (l: Locale) => (l === 'fa' ? 'rtl' : 'ltr');

/** Runs before paint to avoid a flash of the wrong direction/theme. */
export const bootScript = `(function(){try{
var l=localStorage.getItem('site-locale')||'fa';
if(l!=='fa'&&l!=='en')l='fa';
var d=document.documentElement;
d.lang=l;d.dir=(l==='fa'?'rtl':'ltr');
var m=localStorage.getItem('site-theme')||'system';
var dark=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
d.dataset.theme=dark?'dark':'light';
}catch(e){document.documentElement.dataset.theme='dark';}})();`;

type Ctx = {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: Dictionary;
  setLocale: (l: Locale) => void;
  /** Picks the right side of a `{ fa, en }` field, falling back to the other language. */
  pick: <T>(field: { fa: T; en: T } | undefined | null, fallback?: T) => T;
};

const LocaleContext = createContext<Ctx>({
  locale: defaultLocale,
  dir: 'rtl',
  t: dictionaries.fa,
  setLocale: () => {},
  pick: (f, fb) => (f ? (f as any).fa : (fb as any)),
});

export const useI18n = () => useContext(LocaleContext);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = (localStorage.getItem('site-locale') as Locale) || defaultLocale;
    const valid = locales.includes(saved) ? saved : defaultLocale;
    setLocaleState(valid);
    document.documentElement.lang = valid;
    document.documentElement.dir = dirOf(valid);
    setReady(true);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem('site-locale', l);
    document.documentElement.lang = l;
    document.documentElement.dir = dirOf(l);
  }, []);

  const pick = useCallback(
    <T,>(field: { fa: T; en: T } | undefined | null, fallback?: T): T => {
      if (!field) return fallback as T;
      const primary = field[locale];
      const isEmpty =
        primary === undefined || primary === null || primary === '' ||
        (Array.isArray(primary) && primary.length === 0);
      if (!isEmpty) return primary;
      const other = field[locale === 'fa' ? 'en' : 'fa'];
      const otherEmpty =
        other === undefined || other === null || other === '' ||
        (Array.isArray(other) && other.length === 0);
      return (otherEmpty ? (fallback as T) ?? primary : other) as T;
    },
    [locale],
  );

  const value = useMemo<Ctx>(
    () => ({ locale, dir: dirOf(locale), t: dictionaries[locale], setLocale, pick }),
    [locale, setLocale, pick],
  );

  return (
    <LocaleContext.Provider value={value}>
      <div data-i18n-ready={ready}>{children}</div>
    </LocaleContext.Provider>
  );
}

/** Locale-aware number formatting (Persian digits in fa, Latin in en). */
export function useFormat() {
  const { locale } = useI18n();
  const nf = locale === 'fa' ? 'fa-IR' : 'en-US';
  return {
    num: (n: number) => n.toLocaleString(nf),
    compact: (n: number) => new Intl.NumberFormat(nf, { notation: 'compact', maximumFractionDigits: 1 }).format(n),
    date: (d: string | Date | null | undefined) =>
      d ? new Date(d).toLocaleDateString(nf, { year: 'numeric', month: 'long', day: 'numeric' }) : '—',
  };
}
