import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Nav from '@/components/landing/Nav';
import Footer from '@/components/landing/Footer';
import { Link } from '@/lib/routing';
import { siteConfig } from '@/lib/site-config';

type Params = { locale: string };

// Impressum & Datenschutz sind bewusst nicht in generateStaticParams der
// Method-/Water-Seiten enthalten -- next-intl generiert die Segmente ueber
// das [locale]-Layout, die Pfade selbst kommen aus lib/routing.ts (Phase 0).

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });

  return {
    // absolute statt String, damit das title.template aus dem Root-Layout
    // dieses bereits vollstaendige Muster nicht doppelt anhaengt.
    title: { absolute: t('footer.imprint') },
    description: t('legal.imprintDescription'),
    // Rechtsseite ohne eigenen SEO-Wert -- nicht indexieren, Links darauf
    // aber weiter crawlen lassen. Aus der sitemap.xml bewusst ausgeschlossen.
    robots: { index: false, follow: true },
  };
}

export default async function ImprintPage({ params }: { params: Promise<Params> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <Nav />
      <main>
        <div className="kw-container">
          <nav className="kw-breadcrumb" aria-label="breadcrumb">
            <Link href="/">{t('breadcrumb.home')}</Link>
            <span>/</span>
            <span aria-current="page">{t('footer.imprint')}</span>
          </nav>

          <div className="kw-detail">
            <section className="kw-detail__section">
              <span className="kw-kicker">
                <b>§ 5 DDG</b> — Anbieterkennzeichnung
              </span>
              <h1 className="kw-h1">Impressum</h1>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Anbieter</h2>
              <p className="kw-body">
                {siteConfig.operator.name}
                <br />
                {siteConfig.operator.street}
                <br />
                {siteConfig.operator.city}
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Kontakt</h2>
              <p className="kw-body">
                E-Mail:{' '}
                <a className="kw-link" href={`mailto:${siteConfig.operator.email}`}>
                  {siteConfig.operator.email}
                </a>
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
              <p className="kw-body">
                {siteConfig.operator.name}
                <br />
                {siteConfig.operator.street}
                <br />
                {siteConfig.operator.city}
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
