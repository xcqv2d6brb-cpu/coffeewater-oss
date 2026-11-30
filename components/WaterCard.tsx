'use client';
import { useTranslations } from 'next-intl';
import { track } from '@vercel/analytics';
import MineralScale from './MineralScale';
import type { ScoreReason } from '@/lib/scoring';
import type { Range } from '@/data/brewing-profiles';
import { affiliateSearchUrl } from '@/lib/affiliate';
import { formatCalibrationDate } from '@/lib/waters';

type Entry = {
  water: {
    id: string;
    brand: string;
    product: string;
    ca: number;
    mg: number;
    hco3: number;
    na: number;
    carbonation?: 'still' | 'medium' | 'sparkling';
    countries?: string[];
    source?: string;
    verifiedAt?: string;
    verified?: 'high' | 'estimated';
  };
  score: {
    total: number;
    totalHardness: number;
    alkalinity: number;
    reasons: ScoreReason[];
  };
};

type ProfileRanges = {
  totalHardness: Range;
  alkalinity: Range;
  maxSodium: number;
};

type Props = {
  entry: Entry;
  rank: number;
  profile?: ProfileRanges;
  country?: string;
  brewMethod?: string;
  compact?: boolean;
};

// Skalen-Achse etwas breiter als die eigentliche Zielzone anzeigen, damit
// die Zone als Band innerhalb der Skala sichtbar ist statt sie auszufuellen.
function paddedAxis(r: Range): { min: number; max: number } {
  const span = r.max - r.min || 1;
  const pad = span * 0.35;
  return { min: Math.max(0, Math.round(r.min - pad)), max: Math.round(r.max + pad) };
}

function isLinkableSource(source?: string): source is string {
  return !!source && /^https?:\/\//.test(source);
}

export default function WaterCard({ entry, rank, profile, country, brewMethod, compact }: Props) {
  const t = useTranslations();
  const tScoring = useTranslations('scoring');
  const tMeasure = useTranslations('measure');
  const { water, score } = entry;

  const carbonation = water.carbonation ?? 'still';
  const probeCountry = country ?? water.countries?.[0];
  const countryLabel = probeCountry ? t(`country.${probeCountry}`) : '';
  const carbonationLabel = t(`carbonation.${carbonation}`);
  const probeNum = String(rank).padStart(3, '0');
  const calibratedAt = formatCalibrationDate(water.verifiedAt);
  const affiliateUrl = affiliateSearchUrl({ brand: water.brand, product: water.product, country: probeCountry ?? '' });

  const thAxis = profile ? paddedAxis(profile.totalHardness) : null;
  const alkAxis = profile ? paddedAxis(profile.alkalinity) : null;

  const [primaryReason, ...restReasons] = score.reasons;

  return (
    <article className={`kw-labcard kw-register${compact ? ' kw-labcard--compact' : ''}`}>
      {!compact && water.verified === 'high' && (
        <div className="kw-stamp">
          <span>{t('waterCard.verifiedStamp')}</span>
          <small>{t('waterCard.verifiedSub')}</small>
        </div>
      )}

      <header className="kw-labcard__head">
        <div>
          <p className="kw-labcard__probe">
            {t('waterCard.probe', { rank: probeNum, carbonation: carbonationLabel, country: countryLabel })}
          </p>
          <h3 className="kw-labcard__name">
            {water.brand.toLowerCase()}
            {water.product ? ` ${water.product.toLowerCase()}` : ''}
          </h3>
          {!compact && brewMethod && (
            <p className="kw-labcard__method">
              {t('waterCard.method', { method: t(`brewMethod.${brewMethod}`) })}
            </p>
          )}
        </div>
        <div className="kw-labcard__score">
          <span className="kw-labcard__score-num">
            {score.total}
            <small>/100</small>
          </span>
          <span className="kw-labcard__score-label">{t('waterCard.scoreLabel')}</span>
        </div>
      </header>

      {!compact && (
        <>
          {profile && thAxis && alkAxis && (
            <div className="kw-labcard__gauges">
              <MineralScale
                abbr="th"
                name={tMeasure('th')}
                value={score.totalHardness}
                unit="ppm"
                min={thAxis.min}
                max={thAxis.max}
                zone={{
                  min: profile.totalHardness.min,
                  ideal: profile.totalHardness.ideal,
                  max: profile.totalHardness.max,
                }}
                zoneLabel={tMeasure('zone', {
                  min: profile.totalHardness.min,
                  max: profile.totalHardness.max,
                  unit: 'ppm',
                })}
              />
              <MineralScale
                abbr="alk"
                name={tMeasure('alk')}
                value={score.alkalinity}
                unit="ppm"
                min={alkAxis.min}
                max={alkAxis.max}
                zone={{
                  min: profile.alkalinity.min,
                  ideal: profile.alkalinity.ideal,
                  max: profile.alkalinity.max,
                }}
                zoneLabel={tMeasure('zone', {
                  min: profile.alkalinity.min,
                  max: profile.alkalinity.max,
                  unit: 'ppm',
                })}
              />
            </div>
          )}

          <p className="kw-labcard__ions">
            <span>Ca {water.ca}</span>
            <span>Mg {water.mg}</span>
            <span>HCO₃ {water.hco3}</span>
            <span>Na {water.na} mg/L</span>
          </p>

          {primaryReason && (
            <div className={`kw-labcard__verdict${score.total < 40 ? ' kw-labcard__verdict--muted' : ''}`}>
              <span className="kw-check">{score.total >= 60 ? '✓' : '·'}</span>
              <div>
                <strong>{tScoring(primaryReason.code, primaryReason.params)}</strong>
                {restReasons.length > 0 && (
                  <ul>
                    {restReasons.map((r, i) => (
                      <li key={i}>· {tScoring(r.code, r.params)}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {water.verified === 'estimated' && (
            <span className="kw-tag" style={{ alignSelf: 'flex-start', fontSize: 10 }}>
              {t('waterCard.estimated')}
            </span>
          )}

          {(calibratedAt || isLinkableSource(water.source) || affiliateUrl) && (
            <footer className="kw-labcard__foot">
              <span>{calibratedAt ? t('waterCard.lastCalibration', { date: calibratedAt }) : ''}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {affiliateUrl && (
                  <>
                    <a
                      className="kw-link"
                      href={affiliateUrl}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                      onClick={() => track('affiliate_click', { placement: compact ? 'result_alt' : 'result_top' })}
                    >
                      {t('affiliate.viewOnAmazon')}
                    </a>
                    <span className="kw-tag" style={{ fontSize: 9, padding: '3px 7px' }}>
                      {t('affiliate.adLabel')}
                    </span>
                  </>
                )}
                {isLinkableSource(water.source) && (
                  <a className="kw-link" href={water.source} target="_blank" rel="noopener noreferrer">
                    {t('waterCard.sourceLink')} →
                  </a>
                )}
              </span>
            </footer>
          )}
        </>
      )}
    </article>
  );
}
