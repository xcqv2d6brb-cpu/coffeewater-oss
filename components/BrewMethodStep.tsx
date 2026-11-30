'use client';
import { useTranslations } from 'next-intl';

const METHODS = ['filter', 'espresso', 'aeropress_moka', 'cold_brew'] as const;

const PROFILE_HINTS: Record<string, string> = {
  filter: 'th 50–175 · alk 40–75',
  espresso: 'th 35–120 · alk 50–130',
  aeropress_moka: 'th 50–150 · alk 40–100',
  cold_brew: 'th 50–200 · alk 30–80',
};

type Props = {
  value: string | null;
  onChange: (m: string) => void;
};

export default function BrewMethodStep({ value, onChange }: Props) {
  const t = useTranslations();
  return (
    <section>
      <span className="kw-kicker" style={{ display: 'block', marginBottom: 16 }}>
        {t('step.brewMethod')}
      </span>
      <ul
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        {METHODS.map((m, i) => {
          const active = value === m;
          return (
            <li key={m}>
              <button
                type="button"
                onClick={() => onChange(m)}
                className={`kw-card ${active ? 'kw-card--active' : ''}`}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: active ? 'var(--kw-ink)' : undefined,
                  background: active ? 'var(--kw-paper)' : undefined,
                  fontFamily: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <span className="kw-mono" style={{ color: 'var(--kw-ink-2)' }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="kw-h3">{t(`brewMethod.${m}`)}</span>
                <span className="kw-spec">{PROFILE_HINTS[m]} · ppm</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
