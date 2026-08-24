import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ToastProvider } from '@/components/ui/Toast';
import { PWARegister } from '@/components/layout/PWARegister';
import { themeScript } from '@/components/ui/Theme';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { siteDefaults as S } from '@/lib/site';
import { env } from '@/lib/env';

export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: { default: `${S.brand} — ${S.tagline}`, template: `%s | ${S.brand}` },
  description: S.intro,
  keywords: ['پژوهش', 'هوش مصنوعی', 'یادگیری ماشین', 'مقالات', 'پروژه', 'research', 'machine learning', 'AI'],
  authors: [{ name: S.owner.name }],
  creator: S.owner.name,
  manifest: '/manifest.webmanifest',
  alternates: { canonical: '/', types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: {
    type: 'website', locale: 'fa_IR', alternateLocale: 'en_US',
    siteName: S.brand, title: `${S.brand} — ${S.tagline}`, description: S.intro,
    url: env.SITE_URL, images: [{ url: '/og.svg', width: 1200, height: 630, alt: S.brand }],
  },
  twitter: { card: 'summary_large_image', title: `${S.brand} — ${S.tagline}`, description: S.intro, images: ['/og.svg'] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#080b14' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unread = user
    ? await prisma.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0)
    : 0;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person', '@id': `${env.SITE_URL}/#person`, name: S.owner.nameEn, alternateName: S.owner.name,
        jobTitle: S.owner.titleEn, description: S.introEn, url: env.SITE_URL, email: S.owner.email,
        sameAs: [S.owner.github, S.owner.linkedin, S.owner.scholar],
        knowsAbout: S.focus,
        knowsLanguage: S.owner.languagesEn,
        address: { '@type': 'PostalAddress', addressCountry: S.owner.locationEn },
      },
      {
        '@type': 'WebSite', '@id': `${env.SITE_URL}/#website`, url: env.SITE_URL, name: S.brandEn,
        description: S.introEn, inLanguage: ['fa-IR', 'en-US'], publisher: { '@id': `${env.SITE_URL}/#person` },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${env.SITE_URL}/search?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <ToastProvider>
          <Navbar user={user} unread={unread} />
          <main id="main" className="flex-1">{children}</main>
          <Footer />
          <PWARegister />
        </ToastProvider>
      </body>
    </html>
  );
}
