import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { LocaleProvider, bootScript } from '@/i18n/LocaleProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { BackToTop } from '@/components/layout/BackToTop';
import { site } from '@/lib/content';

const TITLE = `${site.owner.name.en} — ${site.owner.title.en}`;
const DESC = site.owner.intro.en;

export const metadata: Metadata = {
  metadataBase: new URL(site.siteUrl),
  title: { default: TITLE, template: `%s | ${site.owner.name.en}` },
  description: DESC,
  applicationName: site.owner.name.en,
  authors: [{ name: site.owner.name.en, url: site.owner.github }],
  creator: site.owner.name.en,
  keywords: [
    ...site.focus, 'Ali Hosseini', 'علی حسینی', 'portfolio', 'research', 'AI', 'machine learning',
  ],
  manifest: '/manifest.webmanifest',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website', url: site.siteUrl, siteName: site.owner.name.en,
    title: TITLE, description: DESC, locale: 'fa_IR', alternateLocale: 'en_US',
    images: [{ url: '/og.svg', width: 1200, height: 630, alt: site.owner.name.en }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: ['/og.svg'] },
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${site.siteUrl}/#person`,
        name: site.owner.name.en,
        alternateName: site.owner.name.fa,
        jobTitle: site.owner.title.en,
        description: site.owner.intro.en,
        url: site.siteUrl,
        knowsAbout: site.focus,
        knowsLanguage: ['fa', 'en'],
        address: { '@type': 'PostalAddress', addressCountry: site.owner.location.en },
        sameAs: [site.owner.github, site.owner.linkedin, site.owner.scholar, site.owner.x].filter(Boolean),
      },
      {
        '@type': 'WebSite',
        '@id': `${site.siteUrl}/#website`,
        url: site.siteUrl,
        name: site.owner.name.en,
        description: DESC,
        inLanguage: ['fa-IR', 'en-US'],
        publisher: { '@id': `${site.siteUrl}/#person` },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${site.siteUrl}/search/?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    // lang/dir are corrected before paint by bootScript, then kept in sync by LocaleProvider
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <LocaleProvider>
          <ToastProvider>
            <Navbar />
            <main id="main" className="flex-1">{children}</main>
            <Footer />
            <BackToTop />
          </ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
