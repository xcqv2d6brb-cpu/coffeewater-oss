import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';
import { locales, defaultLocale } from './i18n';

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: 'as-needed',
  // hreflang-Tags bauen wir spaeter selbst via generateMetadata.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/water/[id]': {
      de: '/wasser/[id]',
      en: '/water/[id]',
      fr: '/eau/[id]',
      it: '/acqua/[id]',
      es: '/agua/[id]',
    },
    '/method/[method]': {
      de: '/methode/[method]',
      en: '/method/[method]',
      fr: '/methode/[method]',
      it: '/metodo/[method]',
      es: '/metodo/[method]',
    },
    '/imprint': {
      de: '/impressum',
      en: '/imprint',
      fr: '/mentions-legales',
      it: '/note-legali',
      es: '/aviso-legal',
    },
    '/privacy': {
      de: '/datenschutz',
      en: '/privacy',
      fr: '/confidentialite',
      it: '/privacy',
      es: '/privacidad',
    },
  },
});

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
