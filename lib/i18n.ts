import { getRequestConfig } from 'next-intl/server';

export const locales = ['de', 'en', 'it', 'es', 'fr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'de';

// Fuer openGraph.locale (Open Graph verlangt xx_XX, next-intl liefert nur xx).
// Zentral gepflegt, damit Root-Layout und Segment-generateMetadata (die ihr
// eigenes openGraph-Objekt setzen muessen, siehe dortige Kommentare) dieselbe
// Zuordnung nutzen.
export const OG_LOCALE: Record<Locale, string> = {
  de: 'de_DE',
  en: 'en_US',
  it: 'it_IT',
  es: 'es_ES',
  fr: 'fr_FR',
};

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !locales.includes(locale as Locale)) {
    locale = defaultLocale;
  }
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
