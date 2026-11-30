'use client';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { track } from '@vercel/analytics';
import MineralScale from './MineralScale';
import type { MixResult } from '@/lib/mixing';
import type { Range } from '@/data/brewing-profiles';

type ProfileRanges = {
  totalHardness: Range;
  alkalinity: Range;
  maxSodium: number;
};

type Props = {
  mix: MixResult;
  bestSingleScore: number;
  profile?: ProfileRanges;
  country?: string;
  brewMethod: string;
};

// Gleiche Achsen-Polsterung wie WaterCard, damit die Zielzone als Band
// innerhalb der Skala sichtbar bleibt statt sie auszufuellen.
function paddedAxis(r: Range): { min: number; max: number } {
  const span = r.max - r.min || 1;
  const pad = span * 0.35;
  return { min: Math.max(0, Math.round(r.min - pad)), max: Math.round(r.max + pad) };
}

function brandLabel(water: { brand: string; product: string }): string {
  return `${water.brand} ${water.product}`.trim();
}

export default function MixCard({ mix, bestSingleScore, profile, country, brewMethod }: Props) {
  const t = useTranslations('mix');
  const tMeasure = useTranslations('measure');
  const { score } = mix;

  const thAxis = profile ? paddedAxis(profile.totalHardness) : null;
  const alkAxis = profile ? paddedAxis(profile.alkalinity) : null;

  // mix.water.id kodiert beide Waesser plus Mischverhaeltnis (siehe mixWaters
  // in lib/mixing.ts) -- damit feuert das Event einmal je gezeigter Mischung,
  // nicht bei jedem Re-Render.
  useEffect(() => {
    track('mix_shown', { country: country ?? null, method: brewMethod });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mix.water.id]);

  return (
    <article className="kw-labcard kw-register">
      <header className="kw-labcard__head">
        <div>
          <p className="kw-labcard__probe">{t('kicker')}</p>
          <h3 className="kw-labcard__name">
            {t('parts', {
              partsA: mix.partsA,
              brandA: brandLabel(mix.a).toLowerCase(),
              partsB: mix.partsB,
              brandB: brandLabel(mix.b).toLowerCase(),
            })}
          </h3>
        </div>
        <div className="kw-labcard__score">
          <span className="kw-labcard__score-num kw-mono">
            {score.total}
            <small>/100</small>
          </span>
          <span className="kw-labcard__score-label">{t('vsSingle', { score: bestSingleScore })}</span>
        </div>
      </header>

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

      <p className="kw-labcard__method">{t('howTo')}</p>
    </article>
  );
}
