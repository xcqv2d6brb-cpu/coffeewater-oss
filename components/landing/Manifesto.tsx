import { useTranslations } from 'next-intl';
import { allWaters } from '@/lib/waters';

const STATEMENTS = ['s1', 's2', 's3', 's4'] as const;

export default function Manifesto() {
  const t = useTranslations('manifesto');
  const waterCount = allWaters().length;
  return (
    <section className="kw-mani" id="manifesto">
      <div className="kw-container">
        <div className="kw-mani__grid">
          <div>
            <span className="kw-kicker" style={{ color: 'var(--kw-flare)' }}>
              <b style={{ color: 'var(--kw-flare)' }}>§ 04</b> — {t('eyebrow')}
            </span>
          </div>
          <div>
            <p className="kw-h2 kw-mani__line">{t('line')}</p>
            <ul className="kw-mani__points">
              {STATEMENTS.map((key, i) => (
                <li key={key} className="kw-mani__point">
                  <span className="kw-mono kw-mani__num">0{i + 1}</span>
                  <h3 className="kw-h3 kw-mani__heading">{t(`${key}.title`)}</h3>
                  <p className="kw-mani__body">{t(`${key}.body`)}</p>
                </li>
              ))}
            </ul>
            <div className="kw-mani__story">
              <h3 className="kw-h3 kw-mani__heading">{t('story.title')}</h3>
              <p className="kw-mani__body">{t('story.p1')}</p>
              <p className="kw-mani__body">{t('story.p2')}</p>
              <p className="kw-mani__body">{t('story.p3', { count: waterCount })}</p>
            </div>
            <div className="kw-mani__tap">
              <h3 className="kw-h3 kw-mani__heading">{t('tap.title')}</h3>
              <p className="kw-mani__body">{t('tap.body')}</p>
            </div>
            <a className="kw-link" href="#tool" style={{ fontWeight: 500 }}>
              {t('link')} →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
