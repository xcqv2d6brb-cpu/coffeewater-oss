import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Nav from '@/components/landing/Nav';
import Footer from '@/components/landing/Footer';
import MineralScale from '@/components/MineralScale';
import DelistedWaterPage from '@/components/DelistedWaterPage';
import WaterToToolLink from '@/components/WaterToToolLink';
import { Link, getPathname } from '@/lib/routing';
import { locales, OG_LOCALE, type Locale } from '@/lib/i18n';
import { allWaters, findWater, formatCalibrationDate } from '@/lib/waters';
import { allDelisted, findDelisted } from '@/lib/delisted';
import { DE_REGION_LABELS, isDeRegion } from '@/lib/regions';
import { PROFILES } from '@/data/brewing-profiles';
import {
  scoresForWater,
  bestMethodScore,
  similarWaters,
  verdictBand,
  verdictVariant,
  unionRange,
  paddedAxis,
  groundedReasonFor,
  grundKey,
  answerKey,
  answerParams,
} from '@/lib/seo-data';
import { totalHardness, alkalinity } from '@/lib/chemistry';
import { affiliateSearchUrl, marketplaceForContext } from '@/lib/affiliate';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const VERDICT_VARIANT_COUNT = 2;

type Params = { locale: string; id: string };

// Locale kommt bereits von app/[locale]/layout.tsx (Top-Down-Generierung,
// siehe generateStaticParams-Doku "Multiple Dynamic Segments in a Route").
// Next ruft diese Funktion einmal je vom Layout generiertem Locale auf;
// die id-Liste ist unabhaengig vom Locale, daher wird das Argument ignoriert.
export function generateStaticParams() {
  return [...allWaters(), ...allDelisted()].map((w) => ({ id: w.id }));
}

function round0(n: number): number {
  return Math.round(n);
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, id } = await params;
  const water = findWater(id);

  if (!water) {
    const delisted = findDelisted(id);
    if (!delisted) return {};

    const tDelisted = await getTranslations({ locale, namespace: 'waterDetail.delisted' });
    const th = round0(totalHardness(delisted.ca, delisted.mg));
    const alk = round0(alkalinity(delisted.hco3));

    // "nicht mehr im Handel" (metaTitle) ist eine Tatsachenbehauptung, die fuer
    // 'unverified' (Daten nicht mehr belegt, aber Verkaufsstatus unklar) nicht
    // stimmt -- eigener, neutraler Titel ohne diese Behauptung.
    const titleKey = delisted.delistedNote === 'unverified' ? 'metaTitleUnverified' : 'metaTitle';
    const title = tDelisted(titleKey, { brand: delisted.brand, product: delisted.product });
    const description = tDelisted('metaDescription', { brand: delisted.brand, product: delisted.product, th, alk });

    const languages: Record<string, string> = {};
    for (const l of locales) {
      languages[l] = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: l });
    }
    languages['x-default'] = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: 'en' });
    const canonical = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: locale as Locale });
    const ogImage = { url: '/opengraph-image', width: 1200, height: 630 };

    return {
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

  const t = await getTranslations({ locale, namespace: 'waterDetail' });
  const th = round0(totalHardness(water.ca, water.mg));
  const alk = round0(alkalinity(water.hco3));
  const best = bestMethodScore(water);
  const methodLabel = best.profile.label[locale as Locale];
  const reason = groundedReasonFor(best);

  const title = t('metaTitle', { brand: water.brand, product: water.product });
  const description =
    reason.kind === 'good'
      ? t('metaDescriptionGood', {
          brand: water.brand,
          product: water.product,
          th,
          alk,
          score: best.score.total,
          method: methodLabel,
        })
      : t('metaDescriptionPoor', {
          brand: water.brand,
          product: water.product,
          th,
          alk,
          grund: t(grundKey(reason)),
        });

  const languages: Record<string, string> = {};
  for (const l of locales) {
    languages[l] = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: l });
  }
  languages['x-default'] = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: 'en' });
  const canonical = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: locale as Locale });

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

export default async function WaterDetailPage({ params }: { params: Promise<Params> }) {
  const { locale, id } = await params;
  const water = findWater(id);

  if (!water) {
    const delisted = findDelisted(id);
    if (!delisted) notFound();

    setRequestLocale(locale);
    return <DelistedWaterPage water={delisted} locale={locale as Locale} />;
  }

  setRequestLocale(locale);
  const t = await getTranslations();
  const tScoring = await getTranslations('scoring');
  const tWater = await getTranslations('waterDetail');
  const tCard = await getTranslations('waterCard');
  const tAffiliate = await getTranslations('affiliate');

  const carbonationLabel = t(`carbonation.${water.carbonation}`);
  const countriesLabel = water.countries.map((c) => t(`country.${c}`)).join(', ');
  const calibratedAt = formatCalibrationDate(water.verifiedAt);

  // Land fuer den Haupt-CTA: erstes Wasser-Land, das zum aktuellen Locale
  // passt, sonst das erste Land des Wassers ueberhaupt.
  const affiliateMarket = marketplaceForContext({ locale: locale as Locale });
  const affiliateCountry = water.countries.includes(affiliateMarket) ? affiliateMarket : water.countries[0];
  const affiliateUrl = affiliateSearchUrl({ brand: water.brand, product: water.product, country: affiliateCountry });

  const th = totalHardness(water.ca, water.mg);
  const alk = alkalinity(water.hco3);
  const thAxis = paddedAxis(unionRange(PROFILES.map((p) => p.totalHardness)));
  const alkAxis = paddedAxis(unionRange(PROFILES.map((p) => p.alkalinity)));

  const methodScores = scoresForWater(water);
  const best = bestMethodScore(water);
  const bestMethodLabel = best.profile.label[locale as Locale];
  const answerReason = groundedReasonFor(best);
  const answerSentence = tWater(
    answerKey(answerReason),
    answerParams(answerReason, {
      method: bestMethodLabel,
      score: best.score.total,
      brand: water.brand,
      product: water.product,
    }),
  );

  const isSparkling = water.carbonation !== 'still';
  let verdictText: string;
  if (isSparkling) {
    verdictText = tWater('verdict.sparkling', { brand: water.brand, product: water.product });
  } else {
    const band = verdictBand(best.score.total);
    const variant = verdictVariant(water.id, VERDICT_VARIANT_COUNT);
    verdictText = tWater(`verdict.${band}.v${variant}`, {
      brand: water.brand,
      product: water.product,
      bestMethod: bestMethodLabel,
      score: best.score.total,
    });
  }

  const similar = similarWaters(water);
  const displayName = `${water.brand.toLowerCase()}${water.product ? ` ${water.product.toLowerCase()}` : ''}`;

  const jsonLdProduct = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${water.brand} ${water.product}`.trim(),
    brand: { '@type': 'Brand', name: water.brand },
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Calcium', value: water.ca, unitText: 'mg/L' },
      { '@type': 'PropertyValue', name: 'Magnesium', value: water.mg, unitText: 'mg/L' },
      { '@type': 'PropertyValue', name: 'Bicarbonate', value: water.hco3, unitText: 'mg/L' },
      { '@type': 'PropertyValue', name: 'Sodium', value: water.na, unitText: 'mg/L' },
      ...(water.so4 != null ? [{ '@type': 'PropertyValue', name: 'Sulfate', value: water.so4, unitText: 'mg/L' }] : []),
      ...(water.cl != null ? [{ '@type': 'PropertyValue', name: 'Chloride', value: water.cl, unitText: 'mg/L' }] : []),
    ],
  };

  const homePath = getPathname({ href: '/', locale: locale as Locale });
  const waterPath = getPathname({ href: { pathname: '/water/[id]', params: { id } }, locale: locale as Locale });
  const jsonLdBreadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('breadcrumb.home'), item: `${SITE_URL}${homePath}` },
      { '@type': 'ListItem', position: 2, name: `${water.brand} ${water.product}`.trim(), item: `${SITE_URL}${waterPath}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdProduct) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }} />
      <Nav />
      <main>
        <div className="kw-container">
          <nav className="kw-breadcrumb" aria-label="breadcrumb">
            <Link href="/">{t('breadcrumb.home')}</Link>
            <span>/</span>
            <span aria-current="page">{displayName}</span>
          </nav>

          <div className="kw-detail">
            <section className="kw-detail__section">
              <article className="kw-labcard kw-register">
                {water.verified === 'high' && (
                  <div className="kw-stamp">
                    <span>{tCard('verifiedStamp')}</span>
                    <small>{tCard('verifiedSub')}</small>
                  </div>
                )}
                <header className="kw-labcard__head">
                  <div>
                    <p className="kw-labcard__probe">
                      {tWater('kicker', { carbonation: carbonationLabel, countries: countriesLabel })}
                    </p>
                    <h1 className="kw-labcard__name">{displayName}</h1>
                    <p className="kw-labcard__answer">{answerSentence}</p>
                    <p className="kw-body-s" style={{ marginTop: 8 }}>
                      <WaterToToolLink waterId={water.id}>{tWater('toolLinkText')}</WaterToToolLink>
                    </p>
                  </div>
                  {affiliateUrl && (
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <a
                        href={affiliateUrl}
                        target="_blank"
                        rel="sponsored nofollow noopener"
                        className="kw-btn kw-btn--accent kw-btn--sm"
                      >
                        {tAffiliate('viewOnAmazon')}
                      </a>
                      <div
                        className="kw-mono"
                        style={{
                          marginTop: 8,
                          fontSize: 10,
                          color: 'var(--kw-ink-2)',
                          textTransform: 'uppercase',
                          letterSpacing: '.1em',
                        }}
                      >
                        {tAffiliate('adLabel')}
                      </div>
                    </div>
                  )}
                </header>

                {water.retailers && water.retailers.length > 0 && (
                  <div className="kw-badgerow">
                    {water.retailers.map((r) => (
                      <span key={r} className="kw-tag">
                        {r}
                      </span>
                    ))}
                  </div>
                )}

                {water.availability === 'regional' && water.regions && water.regions.length > 0 && (
                  <p
                    className="kw-mono"
                    style={{ fontSize: 12, color: 'var(--kw-ink-2)', margin: 0 }}
                  >
                    {tWater('regionalIn', {
                      regions: water.regions
                        .filter(isDeRegion)
                        .map((c) => DE_REGION_LABELS[c])
                        .join(', '),
                    })}
                  </p>
                )}

                <div className="kw-labcard__gauges">
                  <MineralScale
                    abbr="th"
                    name={t('measure.th')}
                    value={th}
                    unit="ppm"
                    min={thAxis.min}
                    max={thAxis.max}
                  />
                  <MineralScale
                    abbr="alk"
                    name={t('measure.alk')}
                    value={alk}
                    unit="ppm"
                    min={alkAxis.min}
                    max={alkAxis.max}
                  />
                </div>

                <div>
                  <p className="kw-eyebrow" style={{ color: 'var(--kw-ink-2)', marginBottom: 8 }}>
                    {tWater('ionsHeading')}
                  </p>
                  <p className="kw-labcard__ions">
                    <span>Ca {water.ca} mg/L</span>
                    <span>Mg {water.mg} mg/L</span>
                    <span>HCO₃ {water.hco3} mg/L</span>
                    <span>Na {water.na} mg/L</span>
                    {water.so4 != null && <span>SO₄ {water.so4} mg/L</span>}
                    {water.cl != null && <span>Cl {water.cl} mg/L</span>}
                  </p>
                </div>

                {water.verified === 'estimated' && <span className="kw-tag">{tCard('estimated')}</span>}

                <footer className="kw-labcard__foot">
                  <span>{calibratedAt ? tCard('lastCalibration', { date: calibratedAt }) : ''}</span>
                  {/^https?:\/\//.test(water.source) && (
                    <a className="kw-link" href={water.source} target="_blank" rel="nofollow noopener noreferrer">
                      {tCard('sourceLink')} →
                    </a>
                  )}
                </footer>
              </article>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">{tWater('suitableHeading')}</h2>
              <div className="kw-methodlist">
                {methodScores.map(({ profile, score }) => {
                  const topReason = score.reasons[0];
                  return (
                    <div key={profile.id} className="kw-methodrow">
                      <span className="kw-methodrow__name">
                        <Link href={{ pathname: '/method/[method]', params: { method: profile.id } }}>
                          {profile.label[locale as Locale]}
                        </Link>
                      </span>
                      <span className="kw-methodrow__score">
                        {score.total}
                        <small>/100</small>
                      </span>
                      {topReason && (
                        <p className="kw-methodrow__reason">{tScoring(topReason.code, topReason.params)}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className={`kw-verdict${isSparkling || best.score.total < 50 ? ' kw-verdict--muted' : ''}`}>
                {verdictText}
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">{tWater('similarHeading')}</h2>
              {similar.length > 0 ? (
                <div className="kw-similar-grid">
                  {similar.map((w) => {
                    const wTH = round0(totalHardness(w.ca, w.mg));
                    const wAlk = round0(alkalinity(w.hco3));
                    return (
                      <Link
                        key={w.id}
                        href={{ pathname: '/water/[id]', params: { id: w.id } }}
                        className="kw-similar-card"
                      >
                        <span className="kw-similar-card__name">
                          {w.brand.toLowerCase()}
                          {w.product ? ` ${w.product.toLowerCase()}` : ''}
                        </span>
                        <span className="kw-similar-card__spec">
                          <span>th {wTH}</span>
                          <span>alk {wAlk}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p className="kw-body-s" style={{ color: 'var(--kw-ink-2)' }}>
                  {tWater('similarEmpty')}
                </p>
              )}
            </section>

            <section className="kw-detail__cta">
              <div>
                <h2 className="kw-h3" style={{ color: 'var(--kw-snow)', margin: 0 }}>
                  {tWater('ctaHeading')}
                </h2>
              </div>
              <Link href={{ pathname: '/', hash: 'tool' }} className="kw-btn kw-btn--accent">
                {tWater('ctaText')}
              </Link>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
