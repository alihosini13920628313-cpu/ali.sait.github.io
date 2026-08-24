import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/dashboard', '/secure-control-area', '/login', '/register', '/reset-password', '/verify-email'] },
      { userAgent: 'GPTBot', allow: ['/articles', '/research', '/projects'], disallow: '/' },
    ],
    sitemap: `${env.SITE_URL}/sitemap.xml`,
    host: env.SITE_URL,
  };
}
