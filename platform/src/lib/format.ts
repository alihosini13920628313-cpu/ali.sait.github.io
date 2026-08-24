export const num = (n: number, locale = 'fa') => n.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US');

export const compact = (n: number, locale = 'fa') =>
  new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const dateLong = (d: Date | string | null | undefined, locale = 'fa') =>
  d ? new Date(d).toLocaleDateString(locale === 'fa' ? 'fa-IR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';

export const dateShort = (d: Date | string | null | undefined, locale = 'fa') =>
  d ? new Date(d).toLocaleDateString(locale === 'fa' ? 'fa-IR' : 'en-US', { year: '2-digit', month: 'short', day: 'numeric' }) : '—';

export function timeAgo(d: Date | string, locale = 'fa') {
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-US', { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, sec] of units) {
    if (Math.abs(diff) >= sec) return rtf.format(-Math.round(diff / sec), unit);
  }
  return rtf.format(0, 'minute');
}

export const typeLabel: Record<string, { fa: string; en: string; icon: string; href: string }> = {
  ARTICLE: { fa: 'مقاله', en: 'Article', icon: 'book', href: '/articles' },
  RESEARCH: { fa: 'پژوهش', en: 'Research', icon: 'flask', href: '/research' },
  PROJECT: { fa: 'پروژه', en: 'Project', icon: 'layers', href: '/projects' },
  PROGRAM: { fa: 'ابزار', en: 'Program', icon: 'cpu', href: '/programs' },
  TUTORIAL: { fa: 'آموزش', en: 'Tutorial', icon: 'play', href: '/tutorials' },
  DOC: { fa: 'مستند', en: 'Doc', icon: 'file', href: '/docs' },
};

export const contentHref = (type: string, slug: string) => `${typeLabel[type]?.href ?? '/search'}/${slug}`;

export const statusLabel: Record<string, { fa: string; cls: string }> = {
  DRAFT: { fa: 'پیش‌نویس', cls: 'badge-muted' },
  REVIEW: { fa: 'در بازبینی', cls: 'badge-warning' },
  PUBLISHED: { fa: 'منتشرشده', cls: 'badge-success' },
  ARCHIVED: { fa: 'بایگانی', cls: 'badge-muted' },
};

export const bytes = (b: number) => {
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0, n = b;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${u[i]}`;
};
