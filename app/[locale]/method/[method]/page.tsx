import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Nav from '@/components/landing/Nav';
import Footer from '@/components/landing/Footer';
import MineralScale from '@/components/MineralScale';
import { Link, getPathname } from '@/lib/routing';
import { locales, OG_LOCALE, type Locale } from '@/lib/i18n';
import { PROFILES, type BrewProfile } from '@/data/brewing-profiles';
import { allWaters } from '@/lib/waters';
import { topWatersForCountry, paddedAxis, SEO_COUNTRIES } from '@/lib/seo-data';
import { totalHardness, alkalinity } from '@/lib/chemistry';
import { EQUIPMENT } from '@/data/equipment';
import { equipmentSearchUrl } from '@/lib/affiliate';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const TOP_LIMIT = 10;

type Params = { locale: string; method: string };

function findProfile(id: string): BrewProfile | undefined {
  return PROFILES.find((p) => p.id === id);
}

// Locale kommt bereits von app/[locale]/layout.tsx (Top-Down-Generierung);
// die Methoden-Liste ist unabhaengig vom Locale, daher wird das Argument ignoriert.
export function generateStaticParams() {
  return PROFILES.map((p) => ({ method: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, method } = await params;
  const profile = findProfile(method);
  if (!profile) return {};

  const t = await getTranslations({ locale, namespace: 'methodGuide' });
  const methodLabel = profile.label[locale as Locale];

  const title = t('metaTitle', { method: methodLabel });
  const description = t('metaDescription', {
    method: methodLabel,
    thMin: profile.totalHardness.min,
    thMax: profile.totalHardness.max,
    alkMin: profile.alkalinity.min,
    alkMax: profile.alkalinity.max,
  });

  const languages: Record<string, string> = {};
  for (const l of locales) {
    languages[l] = getPathname({ href: { pathname: '/method/[method]', params: { method } }, locale: l });
  }
  languages['x-default'] = getPathname({
    href: { pathname: '/method/[method]', params: { method } },
    locale: 'en',
  });
  const canonical = getPathname({
    href: { pathname: '/method/[method]', params: { method } },
    locale: locale as Locale,
  });

  // openGraph wird pro Segment ersetzt statt mit dem Layout gemischt --
  // Bild-Referenz auf das eine Root-OG-Bild daher hier wiederholen.
  const ogImage = { url: '/opengraph-image', width: 1200, height: 630 };

  return {
    // absolute statt String, damit das title.template aus dem Root-Layout
    // ("%s · coffeewater") dieses bereits vollstaendige Muster nicht doppelt anhaengt.
    title: { absolute: title },
    description,
    alternates: { canonical, languages },
    openGraph: {
      title,
      description,
      url: canonical,
      images: [ogImage],
      siteName: 'Coffeewater',
      locale: OG_LOCALE[locale as Locale],
    },
  };
}

export default async function MethodGuidePage({ params }: { params: Promise<Params> }) {
  const { locale, method } = await params;
  const profile = findProfile(method);
  if (!profile) notFound();

  setRequestLocale(locale);
  const t = await getTranslations();
  const tMethod = await getTranslations('methodGuide');
  const tEquipment = await getTranslations('equipment');
  const tAffiliate = await getTranslations('affiliate');

  const methodLabel = profile.label[locale as Locale];
  const thAxis = paddedAxis(profile.totalHardness);
  const alkAxis = paddedAxis(profile.alkalinity);

  const equipmentEntries = EQUIPMENT.map((item) => ({
    item,
    url: equipmentSearchUrl({ searchTerm: item.searchTerm, locale: locale as Locale }),
  })).filter((entry): entry is { item: (typeof EQUIPMENT)[number]; url: string } => entry.url !== null);

  const countryTops = SEO_COUNTRIES.map((country) => ({
    country,
    entries: topWatersForCountry(country, profile, allWaters(), TOP_LIMIT),
  }));

  const homePath = getPathname({ href: '/', locale: locale as Locale });
  const methodPath = getPathname({
    href: { pathname: '/method/[method]', params: { method } },
    locale: locale as Locale,
  });

  const jsonLdBreadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('breadcrumb.home'), item: `${SITE_URL}${homePath}` },
      { '@type': 'ListItem', position: 2, name: methodLabel, item: `${SITE_URL}${methodPath}` },
    ],
  };

  const topDE = countryTops.find((c) => c.country === 'DE');
  const jsonLdItemList = topDE
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${methodLabel} — top 10 DE`,
        itemListElement: topDE.entries.map((entry, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${entry.water.brand} ${entry.water.product}`.trim(),
          url: `${SITE_URL}${getPathname({
            href: { pathname: '/water/[id]', params: { id: entry.water.id } },
            locale: locale as Locale,
          })}`,
        })),
      }
    : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }} />
      {jsonLdItemList && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdItemList) }} />
      )}
      <Nav />
      <main>
        <div className="kw-container">
          <nav className="kw-breadcrumb" aria-label="breadcrumb">
            <Link href="/">{t('breadcrumb.home')}</Link>
            <span>/</span>
            <span aria-current="page">{methodLabel}</span>
          </nav>

          <div className="kw-detail">
            <section className="kw-detail__section">
              <h1 className="kw-h1">{methodLabel}</h1>
              <p className="kw-body" style={{ color: 'var(--kw-ink-2)', maxWidth: 640 }}>
                {tMethod(`intro.${profile.id}`)}
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">{tMethod('measureHeading')}</h2>
              <div className="kw-protocol kw-register">
                <span className="kw-crop kw-crop--tl">+</span>
                <span className="kw-crop kw-crop--tr">+</span>
                <span className="kw-crop kw-crop--bl">+</span>
                <span className="kw-crop kw-crop--br">+</span>
                <div className="kw-protocol__gauges">
                  <MineralScale
                    abbr="th"
                    name={t('measure.th')}
                    value={profile.totalHardness.ideal}
                    unit="ppm"
                    min={thAxis.min}
                    max={thAxis.max}
                    zone={profile.totalHardness}
                    zoneLabel={t('measure.zone', {
                      min: profile.totalHardness.min,
                      max: profile.totalHardness.max,
                      unit: 'ppm',
                    })}
                  />
                  <MineralScale
                    abbr="alk"
                    name={t('measure.alk')}
                    value={profile.alkalinity.ideal}
                    unit="ppm"
                    min={alkAxis.min}
                    max={alkAxis.max}
                    zone={profile.alkalinity}
                    zoneLabel={t('measure.zone', {
                      min: profile.alkalinity.min,
                      max: profile.alkalinity.max,
                      unit: 'ppm',
                    })}
                  />
                </div>
                <dl className="kw-factrow" style={{ marginTop: 26 }}>
                  <div>
                    <dt>{tMethod('maxSodiumLabel')}</dt>
                    <dd>{profile.maxSodium} mg/L</dd>
                  </div>
                  <div>
                    <dt>{tMethod('preferMagnesiumLabel')}</dt>
                    <dd>{profile.preferMagnesium ? tMethod('preferMagnesiumYes') : tMethod('preferMagnesiumNo')}</dd>
                  </div>
                </dl>
              </div>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">{tMethod('sourcesHeading')}</h2>
              <ul className="kw-sources">
                {profile.sources.map((source, i) => (
                  <li key={i}>{source}</li>
                ))}
              </ul>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">{tMethod('topHeading')}</h2>
              <div className="kw-top10__jump">
                {countryTops.map(({ country }) => (
                  <a key={country} href={`#top-${country}`} className="kw-tag">
                    {t(`country.${country}`)}
                  </a>
                ))}
              </div>
              <div className="kw-top10">
                {countryTops.map(({ country, entries }) => (
                  <div key={country} id={`top-${country}`} className="kw-top10__country">
                    <span className="kw-kicker">{tMethod('topSubheading', { country: t(`country.${country}`) })}</span>
                    <ol className="kw-top10__list">
                      {entries.map((entry, i) => {
                        const wTH = Math.round(totalHardness(entry.water.ca, entry.water.mg));
                        const wAlk = Math.round(alkalinity(entry.water.hco3));
                        return (
                          <li key={entry.water.id} className="kw-top10__row">
                            <span className="kw-top10__rank">{String(i + 1).padStart(2, '0')}</span>
                            <span className="kw-top10__name">
                              <Link href={{ pathname: '/water/[id]', params: { id: entry.water.id } }}>
                                {entry.water.brand.toLowerCase()}
                                {entry.water.product ? ` ${entry.water.product.toLowerCase()}` : ''}
                              </Link>
                            </span>
                            <span className="kw-top10__score">
                              {entry.score.total}
                              <small>/100</small>
                            </span>
                            <span className="kw-top10__meta">
                              th {wTH} · alk {wAlk}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
              </div>
            </section>

            {equipmentEntries.length > 0 && (
              <section className="kw-detail__section">
                <h2 className="kw-h3 kw-detail__title">{tMethod('equipmentHeading')}</h2>
                <div className="kw-equipment-grid">
                  {equipmentEntries.map(({ item, url }) => (
                    <div key={item.id} className="kw-equipment-card">
                      <span className="kw-tag" style={{ alignSelf: 'flex-start' }}>
                        {tEquipment(`items.${item.id}.category`)}
                      </span>
                      <h3 className="kw-equipment-card__name">{item.name}</h3>
                      <p className="kw-equipment-card__why">{tEquipment(`items.${item.id}.relevance`)}</p>
                      <div className="kw-equipment-card__foot">
                        <span className="kw-spec">{item.priceBandEur} €</span>
                        <a href={url} target="_blank" rel="sponsored nofollow noopener" className="kw-link">
                          {tAffiliate('viewOnAmazon')}
                        </a>
                        <span className="kw-tag" style={{ fontSize: 9, padding: '3px 7px' }}>
                          {tAffiliate('adLabel')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
