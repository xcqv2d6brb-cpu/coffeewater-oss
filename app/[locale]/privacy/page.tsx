import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Nav from '@/components/landing/Nav';
import Footer from '@/components/landing/Footer';
import { Link } from '@/lib/routing';
import { siteConfig } from '@/lib/site-config';

type Params = { locale: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });

  return {
    // absolute statt String, damit das title.template aus dem Root-Layout
    // dieses bereits vollstaendige Muster nicht doppelt anhaengt.
    title: { absolute: t('footer.privacy') },
    description: t('legal.privacyDescription'),
    // Rechtsseite ohne eigenen SEO-Wert -- nicht indexieren, Links darauf
    // aber weiter crawlen lassen. Aus der sitemap.xml bewusst ausgeschlossen.
    robots: { index: false, follow: true },
  };
}

export default async function PrivacyPage({ params }: { params: Promise<Params> }) {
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
            <span aria-current="page">{t('footer.privacy')}</span>
          </nav>

          <div className="kw-detail">
            <section className="kw-detail__section">
              <span className="kw-kicker">
                <b>Art. 13 DSGVO</b> — Datenschutzerklärung
              </span>
              <h1 className="kw-h1">Datenschutz</h1>
              <p className="kw-body" style={{ color: 'var(--kw-ink-2)', maxWidth: 640 }}>
                Diese Erklärung informiert darüber, welche personenbezogenen Daten beim Besuch von
                coffeewater verarbeitet werden und auf welcher Grundlage.
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Verantwortlicher</h2>
              <p className="kw-body">
                {siteConfig.operator.name}
                <br />
                {siteConfig.operator.street}
                <br />
                {siteConfig.operator.city}
                <br />
                E-Mail:{' '}
                <a className="kw-link" href={`mailto:${siteConfig.operator.email}`}>
                  {siteConfig.operator.email}
                </a>
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Hosting</h2>
              <p className="kw-body">
                Diese Website wird bei Vercel Inc. gehostet. Beim Aufruf einer Seite verarbeitet Vercel
                automatisch technische Server-Logs (u. a. IP-Adresse, aufgerufene URL, Zeitpunkt,
                Browsertyp), um den Betrieb sicher und stabil bereitzustellen. Rechtsgrundlage ist Art. 6
                Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem funktionsfähigen, sicheren Betrieb).
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Technisch notwendige Cookies</h2>
              <p className="kw-body">
                Diese Website setzt zwei technisch notwendige Cookies: <code>country</code> speichert das
                per IP-Adresse erkannte Land, um passende Ergebnisse vorzuschlagen, und{' '}
                <code>NEXT_LOCALE</code> speichert die gewählte Sprache. Beide sind für die Funktion der
                Seite erforderlich. Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG -- ein Consent-Banner ist
                für diese Cookies nicht erforderlich.
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Etikett-Scan</h2>
              <p className="kw-body">
                Wird die Foto-Funktion genutzt, um ein Flaschenetikett zu scannen, wird das Foto zur
                Analyse an den Vercel AI Gateway und von dort an Anthropic übertragen, um die
                Mineralstoffwerte automatisiert auszulesen. Die Verarbeitung erfolgt nur auf aktive
                Auslösung durch die nutzende Person (Art. 6 Abs. 1 lit. b DSGVO). Das Foto wird von uns
                nicht dauerhaft gespeichert.
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Vercel Analytics</h2>
              <p className="kw-body">
                Zur anonymen Reichweitenmessung wird Vercel Analytics eingesetzt. Der Dienst arbeitet
                cookielos und wertet Besuche ausschließlich aggregiert aus -- es findet keine
                personenbezogene Zuordnung einzelner Besuche statt. Rechtsgrundlage ist Art. 6 Abs. 1 lit.
                f DSGVO (berechtigtes Interesse an anonymer Nutzungsstatistik).
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Amazon-Partnerlinks</h2>
              <p className="kw-body">
                Einzelne Links auf dieser Seite führen zu Amazon und sind als Partnerlinks gekennzeichnet.
                Beim Klick verlässt die Seite coffeewater -- Cookies von Amazon werden erst auf amazon.*
                selbst gesetzt, nicht auf dieser Website.
              </p>
            </section>

            <section className="kw-detail__section">
              <h2 className="kw-h3 kw-detail__title">Betroffenenrechte</h2>
              <p className="kw-body">
                Es besteht das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16 DSGVO), Löschung
                (Art. 17 DSGVO), Einschränkung der Verarbeitung (Art. 18 DSGVO), Datenübertragbarkeit
                (Art. 20 DSGVO) und Widerspruch (Art. 21 DSGVO). Zudem besteht das Recht, sich bei einer
                Datenschutz-Aufsichtsbehörde zu beschweren. Anfragen richten sich an die oben genannte
                E-Mail-Adresse.
              </p>
            </section>

            <section className="kw-detail__section">
              <p className="kw-body-s" style={{ color: 'var(--kw-ink-2)' }}>
                Stand: Juli 2026
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
