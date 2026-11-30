import type { Metadata } from 'next';
import { Inter_Tight, JetBrains_Mono } from 'next/font/google';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';
import { locales, OG_LOCALE, type Locale } from '@/lib/i18n';
import '../globals.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

const interTight = Inter_Tight({
  variable: '--font-sans-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono-jb',
  subsets: ['latin'],
  weight: ['400'],
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) return {};

  const t = await getTranslations({ locale });
  const title = t('title');
  const description = t('hero.lede');

  // app/opengraph-image.tsx liegt eine Ebene ueber [locale] -- die
  // Datei-Konvention wird deshalb nicht automatisch vererbt, sobald dieses
  // Layout ein eigenes openGraph-Objekt setzt (openGraph wird pro Segment
  // ersetzt, nicht gemischt). Bild-URL daher explizit mitgeben.
  const ogImage = { url: '/opengraph-image', width: 1200, height: 630 };

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: '%s · coffeewater' },
    description,
    openGraph: {
      type: 'website',
      siteName: 'Coffeewater',
      locale: OG_LOCALE[locale as Locale],
      title,
      description,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage.url],
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${interTight.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
