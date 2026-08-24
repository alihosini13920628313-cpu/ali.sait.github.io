'use client';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';

type Mode = 'light' | 'dark' | 'system';

export const themeScript = `(function(){try{var m=localStorage.getItem('kavosh-theme')||'system';var d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>('system');

  useEffect(() => { setMode((localStorage.getItem('kavosh-theme') as Mode) || 'system'); }, []);

  const apply = (m: Mode) => {
    localStorage.setItem('kavosh-theme', m);
    setMode(m);
    const dark = m === 'dark' || (m === 'system' && matchMedia('(prefers-color-scheme:dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  };

  const next: Record<Mode, Mode> = { light: 'dark', dark: 'system', system: 'light' };
  const icon = mode === 'light' ? 'sun' : mode === 'dark' ? 'moon' : 'monitor';
  const label = mode === 'light' ? 'روشن' : mode === 'dark' ? 'تیره' : 'سیستم';

  return (
    <button onClick={() => apply(next[mode])} className="icon-btn" title={`حالت نمایش: ${label}`} aria-label={`تغییر حالت نمایش، فعلی: ${label}`}>
      <Icon name={icon} size={17} />
    </button>
  );
}
