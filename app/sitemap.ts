import type { MetadataRoute } from 'next';
import { locales } from '@/lib/i18n';
import { getPathname } from '@/lib/routing';
import { allWaters } from '@/lib/waters';
import { PROFILES } from '@/data/brewing-profiles';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

type Href = Parameters<typeof getPathname>[0]['href'];

function languagesFor(href: Href): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[locale] = `${SITE_URL}${getPathname({ href, locale })}`;
  }
  languages['x-default'] = `${SITE_URL}${getPathname({ href, locale: 'en' })}`;
  return languages;
}

// Alle URLs (Home x5, Wasser x1.945, Methoden x20) in einer Datei --
// weit unter dem 50k-Limit, eine sitemap.xml reicht.
export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    entries.push({
      url: `${SITE_URL}${getPathname({ href: '/', locale })}`,
      changeFrequency: 'weekly',
      priority: 1,
      alternates: { languages: languagesFor('/') },
    });
  }

  for (const water of allWaters()) {
    const href = { pathname: '/water/[id]', params: { id: water.id } } as const;
    for (const locale of locales) {
      entries.push({
        url: `${SITE_URL}${getPathname({ href, locale })}`,
        lastModified: water.verifiedAt,
        changeFrequency: 'monthly',
        priority: 0.5,
        alternates: { languages: languagesFor(href) },
      });
    }
  }

  for (const profile of PROFILES) {
    const href = { pathname: '/method/[method]', params: { method: profile.id } } as const;
    for (const locale of locales) {
      entries.push({
        url: `${SITE_URL}${getPathname({ href, locale })}`,
        changeFrequency: 'monthly',
        priority: 0.7,
        alternates: { languages: languagesFor(href) },
      });
    }
  }

  return entries;
}
