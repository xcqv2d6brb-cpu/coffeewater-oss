'use client';
import { useTranslations, useLocale } from 'next-intl';
import { useParams } from 'next/navigation';
import { Link, useRouter, usePathname } from '@/lib/routing';
import { locales, type Locale } from '@/lib/i18n';

export default function Nav() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();

  // pathname ist der interne (nicht-lokalisierte) Routen-Key aus lib/routing.ts
  // (z.B. "/water/[id]"), nicht der lokalisierte Slug im Browser. Fuer Routen
  // mit dynamischen Segmenten muessen wir die tatsaechlichen Params separat
  // dazugeben, sonst kennt next-intl den Ziel-Slug nicht.
  function changeLocale(next: string) {
    const nextLocale = next as Locale;
    if (pathname === '/water/[id]') {
      if (typeof params.id === 'string') {
        router.replace({ pathname, params: { id: params.id } }, { locale: nextLocale });
      }
      return;
    }
    if (pathname === '/method/[method]') {
      if (typeof params.method === 'string') {
        router.replace({ pathname, params: { method: params.method } }, { locale: nextLocale });
      }
      return;
    }
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <nav className="kw-nav">
      <div className="kw-nav__inner">
        <div className="kw-nav__brandrow">
          <Link href="/" className="kw-nav__brand">
            COFFEEWATER
          </Link>
          <span className="kw-nav__tag">{t('tag')}</span>
        </div>
        <div className="kw-nav__links">
          <Link href={{ pathname: '/', hash: 'tool' }}>{t('tool')}</Link>
          <Link href={{ pathname: '/', hash: 'features' }}>{t('features')}</Link>
          <Link href={{ pathname: '/', hash: 'manifesto' }}>{t('manifesto')}</Link>
        </div>
        <div className="kw-nav__right">
          <span className="kw-nav__status">
            <i />
            {t('status')}
          </span>
          <select
            value={locale}
            onChange={(e) => changeLocale(e.target.value)}
            className="kw-mono"
            aria-label={t('language')}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--kw-ink)' }}
          >
            {locales.map((l: Locale) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>
    </nav>
  );
}
