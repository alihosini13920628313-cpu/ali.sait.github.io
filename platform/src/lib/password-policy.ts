export function passwordIssues(pw: string, locale: 'fa' | 'en' = 'fa'): string[] {
  const t = (fa: string, en: string) => (locale === 'fa' ? fa : en);
  const out: string[] = [];
  if (pw.length < 10) out.push(t('حداقل ۱۰ کاراکتر', 'At least 10 characters'));
  if (!/[a-z]/.test(pw)) out.push(t('حداقل یک حرف کوچک', 'At least one lowercase letter'));
  if (!/[A-Z]/.test(pw)) out.push(t('حداقل یک حرف بزرگ', 'At least one uppercase letter'));
  if (!/[0-9]/.test(pw)) out.push(t('حداقل یک رقم', 'At least one digit'));
  if (!/[^A-Za-z0-9]/.test(pw)) out.push(t('حداقل یک نماد', 'At least one symbol'));
  if (/^(password|123456|qwerty|admin)/i.test(pw)) out.push(t('رمز بسیار رایج است', 'Password is too common'));
  return out;
}

export function passwordStrength(pw: string): number {
  let s = 0;
  if (pw.length >= 10) s += 25;
  if (pw.length >= 14) s += 15;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s += 20;
  if (/[0-9]/.test(pw)) s += 20;
  if (/[^A-Za-z0-9]/.test(pw)) s += 20;
  return Math.min(100, s);
}
