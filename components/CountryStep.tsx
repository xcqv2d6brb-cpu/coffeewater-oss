'use client';
import { useTranslations } from 'next-intl';
import { DE_REGION_CODES, DE_REGION_LABELS } from '@/lib/regions';

const COUNTRIES = ['DE', 'AT', 'IT', 'ES', 'FR'] as const;

const RETAILERS_BY_COUNTRY: Record<string, string[]> = {
  DE: ['rewe', 'edeka', 'lidl', 'aldi', 'netto', 'penny', 'norma', 'kaufland'],
  AT: ['spar', 'billa', 'hofer', 'lidl'],
  IT: ['conad', 'coop', 'esselunga', 'lidl', 'eurospin'],
  ES: ['mercadona', 'carrefour', 'lidl', 'dia', 'alcampo'],
  FR: ['carrefour', 'leclerc', 'auchan', 'monoprix', 'lidl', 'aldi'],
};

type Props = {
  value: string | null;
  onChange: (c: string) => void;
  retailers: string[];
  onRetailersChange: (r: string[]) => void;
  region: string | null;
  onRegionChange: (r: string | null) => void;
};

export default function CountryStep({
  value,
  onChange,
  retailers,
  onRetailersChange,
  region,
  onRegionChange,
}: Props) {
  const t = useTranslations();
  const list = value ? RETAILERS_BY_COUNTRY[value] : null;

  return (
    <section className="kw-stack-lg">
      <div>
        <span className="kw-kicker" style={{ display: 'block', marginBottom: 16 }}>
          {t('step.country')}
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {COUNTRIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              className={`kw-tag ${value === c ? 'kw-tag--active' : ''}`}
              style={{ fontSize: 12, padding: '8px 14px' }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {value === 'DE' && (
        <div>
          <span className="kw-kicker" style={{ display: 'block', marginBottom: 12 }}>
            {t('step.region')}
          </span>
          <select
            value={region ?? ''}
            onChange={(e) => onRegionChange(e.target.value || null)}
            className="kw-mono"
            style={{
              padding: '10px 14px',
              fontSize: 13,
              background: 'transparent',
              border: '1px solid var(--kw-line)',
              borderRadius: 0,
              color: 'inherit',
              maxWidth: '100%',
            }}
          >
            <option value="">{t('step.regionAll')}</option>
            {DE_REGION_CODES.map((c) => (
              <option key={c} value={c}>
                {DE_REGION_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
      )}
      {list && (
        <div>
          <span className="kw-kicker" style={{ display: 'block', marginBottom: 12 }}>
            {t('step.retailers')}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {list.map((r) => {
              const active = retailers.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() =>
                    onRetailersChange(active ? retailers.filter((x) => x !== r) : [...retailers, r])
                  }
                  className={`kw-tag ${active ? 'kw-tag--active' : ''}`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
