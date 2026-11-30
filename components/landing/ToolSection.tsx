'use client';
import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { track } from '@vercel/analytics';
import CountryStep from '@/components/CountryStep';
import BrewMethodStep from '@/components/BrewMethodStep';
import ResultList from '@/components/ResultList';
import type { ScoreResult, Water } from '@/lib/scoring';
import type { MixResult } from '@/lib/mixing';

type RecommendResponse = {
  profileId: string;
  profile: { totalHardness: { min: number; ideal: number; max: number }; alkalinity: { min: number; ideal: number; max: number }; maxSodium: number };
  count: number;
  results: Array<{ water: Water; score: ScoreResult }>;
  mix?: MixResult;
};

// Cookie ist eine externe Quelle: Server-Snapshot null haelt die Hydration
// konsistent, der Client-Snapshot liefert das Land direkt nach dem Mount.
function subscribeNoop() {
  return () => {};
}
function getCookieCountry(): string | null {
  const m = document.cookie.match(/country=([^;]+)/);
  if (!m) return null;
  const c = m[1].toUpperCase();
  return ['DE', 'AT', 'IT', 'ES', 'FR'].includes(c) ? c : null;
}

export default function ToolSection() {
  const t = useTranslations('tool');
  const cookieCountry = useSyncExternalStore(subscribeNoop, getCookieCountry, () => null);
  const [countryChoice, setCountryChoice] = useState<string | null>(null);
  const [retailers, setRetailers] = useState<string[]>([]);
  const [region, setRegion] = useState<string | null>(null);
  const [brewMethod, setBrewMethod] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const country = countryChoice ?? cookieCountry;

  async function fetchResults(
    method: string,
    currentCountry: string,
    currentRetailers: string[],
    currentRegion: string | null,
  ) {
    setLoading(true);
    try {
      const r = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          country: currentCountry,
          brewMethod: method,
          retailers: currentRetailers,
          region: currentRegion ?? undefined,
        }),
      });
      const data = await r.json();
      setResults(data);
      if (r.ok && Array.isArray(data?.results) && data.results.length > 0) {
        track('tool_result', {
          country: currentCountry,
          method,
          ...(currentRegion ? { region: currentRegion } : {}),
          hasMix: Boolean(data.mix),
        });
      }
    } finally {
      setLoading(false);
    }
  }

  function handleBrewMethod(m: string) {
    setBrewMethod(m);
    if (country) void fetchResults(m, country, retailers, region);
  }

  function handleCountry(c: string) {
    setCountryChoice(c);
    setResults(null);
    // Bundesland gilt nur fuer DE -- beim Landwechsel zuruecksetzen.
    const nextRegion = c === 'DE' ? region : null;
    if (c !== 'DE') setRegion(null);
    if (brewMethod) void fetchResults(brewMethod, c, retailers, nextRegion);
  }

  function handleRetailers(r: string[]) {
    setRetailers(r);
    if (brewMethod && country) void fetchResults(brewMethod, country, r, region);
  }

  function handleRegion(r: string | null) {
    setRegion(r);
    if (brewMethod && country) void fetchResults(brewMethod, country, retailers, r);
  }

  return (
    <section className="kw-tool" id="tool">
      <div className="kw-container">
        <div className="kw-tool__head">
          <span className="kw-kicker">
            <b>§ 02</b> — {t('eyebrow')}
          </span>
          <h2 className="kw-h2 kw-tool__title">{t('title')}</h2>
        </div>
        <div className="kw-tool__body">
          <div className="kw-protocol kw-register">
            <span className="kw-crop kw-crop--tl">+</span>
            <span className="kw-crop kw-crop--tr">+</span>
            <span className="kw-crop kw-crop--bl">+</span>
            <span className="kw-crop kw-crop--br">+</span>

            <div className="kw-protocol__field">
              <span className="kw-kicker">{t('field1')}</span>
              <CountryStep
                value={country}
                onChange={handleCountry}
                retailers={retailers}
                onRetailersChange={handleRetailers}
                region={region}
                onRegionChange={handleRegion}
              />
            </div>

            {country && (
              <>
                <div className="kw-protocol__divider" />
                <div className="kw-protocol__field">
                  <span className="kw-kicker">{t('field2')}</span>
                  <BrewMethodStep value={brewMethod} onChange={handleBrewMethod} />
                </div>
              </>
            )}
          </div>

          {loading && (
            <div className="kw-card" style={{ height: 96, opacity: 0.5 }}>
              <span className="kw-mono">…</span>
            </div>
          )}

          {!loading && results && brewMethod && (
            <ResultList data={results} brewMethod={brewMethod} country={country ?? undefined} />
          )}
        </div>
      </div>
    </section>
  );
}
