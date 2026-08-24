const req = (k: string, fallback?: string) => {
  const v = process.env[k] ?? fallback;
  if (v === undefined) throw new Error(`Missing env var: ${k}`);
  return v;
};

export const env = {
  DATABASE_URL: req('DATABASE_URL', 'file:./dev.db'),
  AUTH_SECRET: req('AUTH_SECRET', 'dev-only-change-me-in-production-0123456789abcdef'),
  ADMIN_PATH: req('ADMIN_PATH', '/secure-control-area'),
  SITE_URL: req('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000'),
  AI_PROVIDER: process.env.AI_PROVIDER || 'local',
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_BASE_URL: process.env.AI_BASE_URL || 'https://api.openai.com/v1',
  AI_MODEL: process.env.AI_MODEL || 'gpt-4o-mini',
  isProd: process.env.NODE_ENV === 'production',
};

export const ADMIN_PATH = env.ADMIN_PATH;
