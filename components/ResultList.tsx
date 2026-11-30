'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import WaterCard from './WaterCard';
import MixCard from './MixCard';
import PhotoUploadDialog from './PhotoUploadDialog';
import type { ScoreReason, ScoreResult, Water } from '@/lib/scoring';
import type { MixResult } from '@/lib/mixing';
import type { Range } from '@/data/brewing-profiles';

type ScanResult = { water: unknown; score: { total: number; reasons: ScoreReason[] } } | null;

type ProfileRanges = { totalHardness: Range; alkalinity: Range; maxSodium: number };

type Props = {
  data: {
    results: Array<{ water: Water; score: ScoreResult }>;
    profile?: ProfileRanges;
    mix?: MixResult;
  };
  brewMethod: string;
  country?: string;
};

export default function ResultList({ data, brewMethod, country }: Props) {
  const t = useTranslations();
  const tScoring = useTranslations('scoring');
  const [scanResult, setScanResult] = useState<ScanResult>(null);
  const scanResultRef = useRef<HTMLDivElement>(null);

  // Dialog schliesst sich direkt nach dem Scan (siehe PhotoUploadDialog).
  // Der Trigger-Button liegt zwar meist schon im Viewport, aber auf kurzen
  // mobilen Bildschirmen kann das neu eingeblendete Ergebnis darunter aus
  // dem sichtbaren Bereich fallen — deshalb sanft nachscrollen.
  useEffect(() => {
    if (scanResult) {
      scanResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scanResult]);

  if (!data.results || data.results.length === 0) {
    return <p style={{ color: 'var(--kw-ink-2)' }}>{t('result.noResults')}</p>;
  }

  const top = data.results.slice(0, 3);
  const rest = data.results.slice(3);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <span className="kw-kicker">{t('result.top')}</span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {top.map((r, i) => (
          <WaterCard
            key={r.water.id}
            entry={r}
            rank={i + 1}
            profile={data.profile}
            country={country}
            brewMethod={brewMethod}
          />
        ))}
      </div>
      {data.mix && (
        <MixCard
          mix={data.mix}
          bestSingleScore={data.results[0]?.score.total ?? 0}
          profile={data.profile}
          country={country}
          brewMethod={brewMethod}
        />
      )}
      {rest.length > 0 && (
        <details style={{ marginTop: 8 }}>
          <summary
            className="kw-kicker"
            style={{ cursor: 'pointer', padding: '12px 0', borderTop: '1px solid var(--kw-line)' }}
          >
            {t('result.alternatives')} ({rest.length})
          </summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {rest.map((r, i) => (
              <WaterCard
                key={r.water.id}
                entry={r}
                rank={i + 4}
                profile={data.profile}
                country={country}
                brewMethod={brewMethod}
                compact
              />
            ))}
          </div>
        </details>
      )}
      <hr className="kw-rule" />
      <div>
        <PhotoUploadDialog brewMethod={brewMethod} onResult={setScanResult} />
        {scanResult && (
          <div ref={scanResultRef} className="kw-card" style={{ marginTop: 16, scrollMarginTop: 16 }}>
            <span className="kw-kicker">{t('scan.result')}</span>
            <div className="kw-mono" style={{ fontSize: 28, marginTop: 8 }}>
              {scanResult.score.total}
            </div>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '8px 0 0',
                fontSize: 14,
                color: 'var(--kw-ink-2)',
              }}
            >
              {scanResult.score.reasons.map((r, i) => (
                <li key={i}>· {tScoring(r.code, r.params)}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
