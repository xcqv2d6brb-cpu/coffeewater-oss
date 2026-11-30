import { describe, it, expect } from 'vitest';
import { allWaters } from '@/lib/waters';

// Siehe seo-pages.test.ts: einige Faelle brauchen den vollen Katalog.
const FULL_CATALOG = allWaters().length >= 400;
import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/recommend/route';
import type { ScoreResult, Water } from '@/lib/scoring';

function post(body: unknown) {
  return POST(
    new Request('http://localhost/api/recommend', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }) as unknown as NextRequest,
  );
}

describe('recommend API region param', () => {
  it('nimmt region entgegen und liefert ein Ranking', async () => {
    const res = await post({ country: 'DE', brewMethod: 'filter', region: 'BE' });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { count: number; results: Array<{ water: Water; score: ScoreResult }> };
    expect(data.count).toBeGreaterThan(0);
    expect(data.results[0].water.id).toBeTruthy();
  });

  it('regional fremde Waesser fliegen bei gesetzter region raus', async () => {
    // Solange kein Wasser klassifiziert ist, sind beide Zahlen gleich --
    // der Test fixiert die Invariante region-Ergebnis <= Gesamt-Ergebnis.
    const all = (await (await post({ country: 'DE', brewMethod: 'filter' })).json()) as { count: number };
    const be = (await (await post({ country: 'DE', brewMethod: 'filter', region: 'BE' })).json()) as { count: number };
    expect(be.count).toBeLessThanOrEqual(all.count);
    expect(be.count).toBeGreaterThan(0);
  });

  it('unbekannte region aendert nichts', async () => {
    const all = (await (await post({ country: 'DE', brewMethod: 'filter' })).json()) as { count: number };
    const xx = (await (await post({ country: 'DE', brewMethod: 'filter', region: 'XX' })).json()) as { count: number };
    expect(xx.count).toBe(all.count);
  });
});

describe('recommend API mix field', () => {
  it('IT + espresso liefert eine Mischung mit score >= 80', async () => {
    const res = await post({ country: 'IT', brewMethod: 'espresso' });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { mix?: { score: ScoreResult; partsA: number; partsB: number } };
    expect(data.mix).toBeTruthy();
    expect(data.mix!.score.total).toBeGreaterThanOrEqual(80);
  });

  it('IT + cold_brew liefert keine Mischung', async () => {
    const res = await post({ country: 'IT', brewMethod: 'cold_brew' });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { mix?: unknown };
    expect(data.mix).toBeUndefined();
  });

  it.skipIf(!FULL_CATALOG)('DE + filter ohne region: eine Mischung hat keinen regionalen Partner', async () => {
    const res = await post({ country: 'DE', brewMethod: 'filter' });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      mix?: { a: Water; b: Water };
    };
    expect(data.mix).toBeDefined();
    expect(data.mix!.a.availability).not.toBe('regional');
    expect(data.mix!.b.availability).not.toBe('regional');
  });

  it.skipIf(!FULL_CATALOG)('DE + filter mit gueltiger region: regionale Partner sind in der Mischung erlaubt', async () => {
    const res = await post({ country: 'DE', brewMethod: 'filter', region: 'BY' });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      mix?: { a: Water; b: Water };
    };
    // Mit gueltiger BY-region liefert der Katalog tatsaechlich eine Mischung
    // aus zwei regionalen Waessern -- ohne region wird genau das verworfen
    // (siehe Test oben).
    expect(data.mix).toBeTruthy();
    expect(data.mix!.a.availability === 'regional' || data.mix!.b.availability === 'regional').toBe(true);
  });

  it('single-Request liefert keine Mischung', async () => {
    const single: Water = {
      id: 'test-single',
      brand: 'Test',
      product: 'Wasser',
      ca: 50,
      mg: 10,
      hco3: 100,
      na: 5,
      carbonation: 'still',
      countries: ['DE'],
      source: 'test',
      verifiedAt: '2026-01-01',
    };
    const res = await post({ brewMethod: 'filter', single });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { mix?: unknown };
    expect(data.mix).toBeUndefined();
  });
});
