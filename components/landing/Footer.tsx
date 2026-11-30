import { useTranslations } from 'next-intl';
import { hasAnyAffiliateTag } from '@/lib/affiliate';
import { Link } from '@/lib/routing';

export default function Footer() {
  const t = useTranslations('footer');
  const tAffiliate = useTranslations('affiliate');
  const showAffiliateDisclosure = hasAnyAffiliateTag();
  return (
    <footer className="kw-foot">
      <div className="kw-container">
        <div className="kw-foot__top">
          <div className="kw-foot__brand">COFFEEWATER</div>
          <p className="kw-foot__line">{t('tagline')}</p>
        </div>
        <div className="kw-foot__cols">
          <div>
            <div className="kw-foot__h">{t('col1.label')}</div>
            <ul>
              <li>
                <Link href={{ pathname: '/', hash: 'tool' }}>{t('col1.i1')}</Link>
              </li>
              <li>
                <Link href={{ pathname: '/', hash: 'tool' }}>{t('col1.i2')}</Link>
              </li>
              <li>
                <Link href={{ pathname: '/', hash: 'tool' }}>{t('col1.i3')}</Link>
              </li>
              <li>
                <Link href={{ pathname: '/', hash: 'tool' }}>{t('col1.i4')}</Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="kw-foot__h">{t('col2.label')}</div>
            <ul>
              <li>
                <Link href={{ pathname: '/', hash: 'manifesto' }}>{t('col2.i1')}</Link>
              </li>
              <li>
                <Link href={{ pathname: '/', hash: 'manifesto' }}>{t('col2.i2')}</Link>
              </li>
              <li>
                <Link href={{ pathname: '/', hash: 'manifesto' }}>{t('col2.i3')}</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="kw-foot__bottom">
          <span className="kw-mono">{t('copyright')}</span>
          <span className="kw-mono">
            <Link href="/imprint">{t('imprint')}</Link> · <Link href="/privacy">{t('privacy')}</Link>
          </span>
        </div>
        {showAffiliateDisclosure && <p className="kw-foot__disclosure">{tAffiliate('footerDisclosure')}</p>}
      </div>
    </footer>
  );
}
