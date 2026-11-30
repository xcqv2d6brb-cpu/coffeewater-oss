import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { allWaters } from '@/lib/waters';
import { PROFILES } from '@/data/brewing-profiles';
import MineralScale from '@/components/MineralScale';

// Beispielwerte fuers Messprotokoll im Hero-Visual: leicht neben dem
// Idealwert positioniert, damit der Marker wie eine echte Messung wirkt --
// nicht die Werte eines konkreten Produkts, sondern illustrativ fuer die
// Filter/Pour-Over-Zielzone aus data/brewing-profiles.ts.
const filterProfile = PROFILES.find((p) => p.id === 'filter')!;
const TH_EXAMPLE = Math.round(filterProfile.totalHardness.ideal * 1.16);
const ALK_EXAMPLE = Math.round(filterProfile.alkalinity.ideal * 1.04);

function paddedAxis(min: number, max: number) {
  const pad = (max - min) * 0.35;
  return { axisMin: Math.max(0, Math.round(min - pad)), axisMax: Math.round(max + pad) };
}

export default function Hero() {
  const t = useTranslations('hero');
  const tMeasure = useTranslations('measure');
  const waterCount = allWaters().length;
  const thAxis = paddedAxis(filterProfile.totalHardness.min, filterProfile.totalHardness.max);
  const alkAxis = paddedAxis(filterProfile.alkalinity.min, filterProfile.alkalinity.max);

  return (
    <section className="kw-hero">
      <div className="kw-container kw-hero__grid">
        <div className="kw-hero__copy">
          <span className="kw-kicker">
            <b>§ 01</b> — {t('eyebrow')}
          </span>
          <h1 className="kw-display kw-hero__title">
            {t('titleA')}
            <br />
            <span className="kw-hero__title--accent">{t('titleAccent')}</span> {t('titleB')}
          </h1>
          <p className="kw-hero__lede">{t('lede')}</p>
          <div className="kw-hero__ctas">
            <a href="#tool" className="kw-btn kw-btn--accent">
              {t('cta1')}
              <ArrowRight size={14} strokeWidth={2} />
            </a>
            <a href="#features" className="kw-btn kw-btn--ghost">
              {t('cta2')}
            </a>
          </div>
          <dl className="kw-hero__specs">
            <div>
              <dt>{t('spec.countriesLabel')}</dt>
              <dd>{t('spec.countriesValue')}</dd>
            </div>
            <div>
              <dt>{t('spec.watersLabel')}</dt>
              <dd>{t('spec.watersValue', { count: waterCount })}</dd>
            </div>
            <div>
              <dt>{t('spec.methodsLabel')}</dt>
              <dd>{t('spec.methodsValue')}</dd>
            </div>
            <div>
              <dt>{t('spec.sourcesLabel')}</dt>
              <dd>{t('spec.sourcesValue')}</dd>
            </div>
          </dl>
        </div>

        <div className="kw-hero__visual">
          <div className="kw-protocol kw-register">
            <span className="kw-crop kw-crop--tl">+</span>
            <span className="kw-crop kw-crop--tr">+</span>
            <span className="kw-crop kw-crop--bl">+</span>
            <span className="kw-crop kw-crop--br">+</span>

            <div className="kw-protocol__sheet-head">
              <span>{t('protocol.label')}</span>
              <span>{t('protocol.reference')}</span>
            </div>

            <div className="kw-protocol__gauges">
              <MineralScale
                abbr="th"
                name={tMeasure('th')}
                value={TH_EXAMPLE}
                unit="ppm"
                min={thAxis.axisMin}
                max={thAxis.axisMax}
                zone={{
                  min: filterProfile.totalHardness.min,
                  ideal: filterProfile.totalHardness.ideal,
                  max: filterProfile.totalHardness.max,
                }}
                zoneLabel={tMeasure('zone', {
                  min: filterProfile.totalHardness.min,
                  max: filterProfile.totalHardness.max,
                  unit: 'ppm',
                })}
              />
              <MineralScale
                abbr="alk"
                name={tMeasure('alk')}
                value={ALK_EXAMPLE}
                unit="ppm"
                min={alkAxis.axisMin}
                max={alkAxis.axisMax}
                zone={{
                  min: filterProfile.alkalinity.min,
                  ideal: filterProfile.alkalinity.ideal,
                  max: filterProfile.alkalinity.max,
                }}
                zoneLabel={tMeasure('zone', {
                  min: filterProfile.alkalinity.min,
                  max: filterProfile.alkalinity.max,
                  unit: 'ppm',
                })}
              />
            </div>

            <p className="kw-protocol__footnote">{t('protocol.footnote')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
