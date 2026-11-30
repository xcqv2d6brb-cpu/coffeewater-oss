// Seite fuer eingestellte/nicht mehr belegbare Waesser -- ersetzt den 404 auf
// bereits von Google indexierten URLs (siehe task-1-brief.md). Bewusst ohne
// Score-Karten und ohne Produkt-JSON-LD, da fuer diese Waesser keine
// aktuellen Kaufoptionen mehr existieren.

import { getTranslations } from 'next-intl/server';
import Nav from '@/components/landing/Nav';
import Footer from '@/components/landing/Footer';
import { Link, getPathname } from '@/lib/routing';
import type { Locale } from '@/lib/i18n';
import type { DelistedWater } from '@/lib/delisted';
import { similarWaters } from '@/lib/seo-data';
import { totalHardness, alkalinity } from '@/lib/chemistry';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

function round0(n: number): number {
  return Math.round(n);
}

export default async function DelistedWaterPage({
  water,
  locale,
}: {
  water: DelistedWater;
  locale: Locale;
}) {
  const t = await getTranslations({ locale });
  const tWater = await getTranslations({ locale, namespace: 'waterDetail' });
  const tDelisted = await getTranslations({ locale, namespace: 'waterDetail.delisted' });

  const carbonationLabel = t(`carbonation.${water.carbonation}`);
  const countriesLabel = water.countries.map((c) => t(`country.${c}`)).join(', ');
  const displayName = `${water.brand.toLowerCase()}${water.product ? ` ${water.product.toLowerCase()}` : ''}`;

  const th = round0(totalHardness(water.ca, water.mg));
  const alk = round0(alkalinity(water.hco3));

  const noteText = water.delistedNote === 'unverified' ? tDelisted('noteUnverified') : tDelisted('noteDiscontinued');
  const similar = similarWaters(water, undefined, 3);

  const homePath = getPathname({ href: '/', locale });
  const waterPath = getPathname({ href: { pathname: '/water/[id]', params: { id: water.id } }, locale });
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
                <div className="kw-stamp">
                  <span>{tDelisted('badge')}</span>
                  <small>{noteText}</small>
                </div>
                <header className="kw-labcard__head">
                  <div>
                    <p className="kw-labcard__probe">
                      {tWater('kicker', { carbonation: carbonationLabel, countries: countriesLabel })}
                    </p>
                    <h1 className="kw-labcard__name">{displayName}</h1>
                  </div>
                </header>

                <div>
                  <p className="kw-eyebrow" style={{ color: 'var(--kw-ink-2)', marginBottom: 8 }}>
                    {tDelisted('mineralsHeading')}
                  </p>
                  <p className="kw-labcard__ions">
                    <span>Ca {water.ca} mg/L</span>
                    <span>Mg {water.mg} mg/L</span>
                    <span>HCO₃ {water.hco3} mg/L</span>
                    <span>Na {water.na} mg/L</span>
                    <span>
                      {t('measure.th')} {th} ppm
                    </span>
                    <span>
                      {t('measure.alk')} {alk} ppm
                    </span>
                  </p>
                </div>
              </article>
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
