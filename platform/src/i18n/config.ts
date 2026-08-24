export const locales = ['fa', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'fa';
export const dir = (l: Locale) => (l === 'fa' ? 'rtl' : 'ltr');
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
