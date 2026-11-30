import { describe, it, expect } from 'vitest';
import {
  mixWaters,
  isMixCandidate,
  findBestMix,
  mixWorthShowing,
  MIX_RATIOS,
  MIX_MIN_SCORE,
  MIX_MIN_GAIN,
  type MixResult,
} from '@/lib/mixing';
import { scoreWater, type Water } from '@/lib/scoring';
import { PROFILES } from '@/data/brewing-profiles';
import { watersForCountry } from '@/lib/waters';

const espresso = PROFILES.find((p) => p.id === 'espresso')!;

function makeWater(overrides: Partial<Water> & { id: string }): Water {
  return {
    brand: 'Test',
    product: '',
    ca: 50,
    mg: 20,
    hco3: 150,
    na: 5,
    carbonation: 'still',
    countries: ['XX'],
    source: '',
    verifiedAt: '2026-01-01',
    ...overrides,
  };
}

describe('MIX_RATIOS / constants', () => {
  it('exports the fixed ratio set and thresholds', () => {
    expect(MIX_RATIOS).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
      [1, 3],
      [3, 1],
    ]);
    expect(MIX_MIN_SCORE).toBe(80);
    expect(MIX_MIN_GAIN).toBe(15);
  });
});

describe('mixWaters', () => {
  const a = makeWater({ id: 'a', ca: 10, mg: 2, hco3: 20, na: 2, countries: ['DE', 'FR'] });
  const b = makeWater({ id: 'b', ca: 100, mg: 40, hco3: 300, na: 8, countries: ['DE', 'IT'] });

  it('returns exact averages for a 1:1 mix', () => {
    const m = mixWaters(a, b, 1, 1);
    expect(m.ca).toBeCloseTo(55);
    expect(m.mg).toBeCloseTo(21);
    expect(m.hco3).toBeCloseTo(160);
    expect(m.na).toBeCloseTo(5);
  });

  it('weights a 3:1 mix correctly (3 parts a, 1 part b)', () => {
    const m = mixWaters(a, b, 3, 1);
    expect(m.ca).toBeCloseTo((3 * 10 + 1 * 100) / 4);
    expect(m.mg).toBeCloseTo((3 * 2 + 1 * 40) / 4);
    expect(m.hco3).toBeCloseTo((3 * 20 + 1 * 300) / 4);
    expect(m.na).toBeCloseTo((3 * 2 + 1 * 8) / 4);
  });

  it('builds the mix id from both source ids and the ratio', () => {
    const m = mixWaters(a, b, 2, 1);
    expect(m.id).toBe('mix:a+b:2-1');
  });

  it('clears brand/product and forces still carbonation', () => {
    const m = mixWaters(a, b, 1, 1);
    expect(m.brand).toBe('');
    expect(m.product).toBe('');
    expect(m.carbonation).toBe('still');
  });

  it('intersects countries', () => {
    const m = mixWaters(a, b, 1, 1);
    expect(m.countries).toEqual(['DE']);
  });

  it('averages so4/cl only when both sides have them set', () => {
    const withSo4A = makeWater({ id: 'a2', so4: 10, cl: 4 });
    const withSo4B = makeWater({ id: 'b2', so4: 30, cl: 12 });
    const bothSet = mixWaters(withSo4A, withSo4B, 1, 1);
    expect(bothSet.so4).toBeCloseTo(20);
    expect(bothSet.cl).toBeCloseTo(8);

    const onlyOneHasSo4 = makeWater({ id: 'c2' }); // no so4/cl
    const mixed = mixWaters(withSo4A, onlyOneHasSo4, 1, 1);
    expect(mixed.so4).toBeUndefined();
    expect(mixed.cl).toBeUndefined();
  });
});

describe('isMixCandidate', () => {
  it('rejects sparkling water', () => {
    const sparkling = makeWater({ id: 's', carbonation: 'sparkling' });
    expect(isMixCandidate(sparkling)).toBe(false);
  });

  it('rejects single-retailer chain brands', () => {
    const chainOnly = makeWater({ id: 'chain', retailers: ['lidl'] });
    expect(isMixCandidate(chainOnly)).toBe(false);
  });

  it('accepts still water with no retailer restriction', () => {
    const open = makeWater({ id: 'open' });
    expect(isMixCandidate(open)).toBe(true);
  });

  it('accepts still water available at multiple retailers', () => {
    const multi = makeWater({ id: 'multi', retailers: ['lidl', 'edeka'] });
    expect(isMixCandidate(multi)).toBe(true);
  });

  it('rejects regional water by default', () => {
    const regional = makeWater({ id: 'regional', availability: 'regional', regions: ['BY'] });
    expect(isMixCandidate(regional)).toBe(false);
  });

  it('accepts regional water when allowRegional is set', () => {
    const regional = makeWater({ id: 'regional', availability: 'regional', regions: ['BY'] });
    expect(isMixCandidate(regional, true)).toBe(true);
  });
});

describe('findBestMix', () => {
  it('returns null with fewer than 2 candidates', () => {
    const only = [makeWater({ id: 'solo' })];
    expect(findBestMix(only, espresso)).toBeNull();
    expect(findBestMix([], espresso)).toBeNull();
  });

  it('returns null when candidates drop below 2 after filtering non-candidates', () => {
    const pool = [
      makeWater({ id: 'solo', retailers: ['lidl'] }), // excluded: single chain
      makeWater({ id: 'fizz', carbonation: 'sparkling' }), // excluded: sparkling
      makeWater({ id: 'open' }),
    ];
    expect(findBestMix(pool, espresso)).toBeNull();
  });

  it('finds a mix that scores higher than either single water (too soft + too hard)', () => {
    const tooSoft = makeWater({ id: 'soft', brand: 'Soft Brand', ca: 9.1, mg: 0.6, hco3: 27.9, na: 0.8 });
    const tooHard = makeWater({ id: 'hard', brand: 'Hard Brand', ca: 46, mg: 28, hco3: 287, na: 6.6 });

    const singleSoft = scoreWater(tooSoft, espresso).total;
    const singleHard = scoreWater(tooHard, espresso).total;

    const best = findBestMix([tooSoft, tooHard], espresso);
    expect(best).not.toBeNull();
    expect(best!.score.total).toBeGreaterThan(Math.max(singleSoft, singleHard));
  });

  it('tie-breaks toward the 1:1 ratio when scores are equal', () => {
    const twinA = makeWater({ id: 'twin-a', brand: 'Brand A', ca: 60, mg: 20, hco3: 150, na: 5 });
    const twinB = makeWater({ id: 'twin-b', brand: 'Brand B', ca: 60, mg: 20, hco3: 150, na: 5 });

    const best = findBestMix([twinA, twinB], espresso);
    expect(best).not.toBeNull();
    expect(best!.partsA).toBe(1);
    expect(best!.partsB).toBe(1);
  });

  it('excludes regional water by default even when it would score best', () => {
    const regional = makeWater({ id: 'regional', ca: 9.1, mg: 0.6, hco3: 27.9, na: 0.8, availability: 'regional' });
    const national = makeWater({ id: 'national', ca: 46, mg: 28, hco3: 287, na: 6.6 });
    const otherNational = makeWater({
      id: 'other-national',
      brand: 'Other',
      ca: 40,
      mg: 25,
      hco3: 260,
      na: 6,
    });

    const best = findBestMix([regional, national, otherNational], espresso);
    expect(best).not.toBeNull();
    expect(best!.a.id).not.toBe('regional');
    expect(best!.b.id).not.toBe('regional');
  });

  it('includes regional water when allowRegional is true', () => {
    const regional = makeWater({
      id: 'regional',
      brand: 'Regional Brand',
      ca: 9.1,
      mg: 0.6,
      hco3: 27.9,
      na: 0.8,
      availability: 'regional',
    });
    const national = makeWater({ id: 'national', brand: 'National Brand', ca: 46, mg: 28, hco3: 287, na: 6.6 });

    const best = findBestMix([regional, national], espresso, { allowRegional: true });
    expect(best).not.toBeNull();
    expect([best!.a.id, best!.b.id].sort()).toEqual(['national', 'regional']);
  });

  it('skips pairs with the same brand', () => {
    const a = makeWater({ id: 'a', brand: 'Cristaline', ca: 9.1, mg: 0.6, hco3: 27.9, na: 0.8 });
    const b = makeWater({ id: 'b', brand: 'Cristaline', ca: 46, mg: 28, hco3: 287, na: 6.6 });

    expect(findBestMix([a, b], espresso)).toBeNull();
  });
});

describe('mixWorthShowing', () => {
  const makeMix = (): MixResult => {
    const a = makeWater({ id: 'a' });
    const b = makeWater({ id: 'b' });
    const water = mixWaters(a, b, 1, 1);
    return {
      a,
      b,
      partsA: 1,
      partsB: 1,
      water,
      score: scoreWater(water, espresso),
    } as MixResult;
  };

  it('returns false for null mix', () => {
    expect(mixWorthShowing(null, 50)).toBe(false);
  });

  it('rejects a mix scoring just below MIX_MIN_SCORE even with enough gain', () => {
    const mix = { ...makeMix(), score: { ...makeMix().score, total: 79 } };
    expect(mixWorthShowing(mix, 60)).toBe(false); // gain 19 >= 15, but score 79 < 80
  });

  it('accepts a mix scoring exactly MIX_MIN_SCORE with enough gain', () => {
    const base = makeMix();
    const mix = { ...base, score: { ...base.score, total: 80 } };
    expect(mixWorthShowing(mix, 65)).toBe(true); // score 80 >= 80, gain 15 >= 15
  });

  it('rejects a mix with gain just below MIX_MIN_GAIN', () => {
    const base = makeMix();
    const mix = { ...base, score: { ...base.score, total: 80 } };
    expect(mixWorthShowing(mix, 66)).toBe(false); // gain 14 < 15
  });

  it('accepts a mix with gain exactly MIX_MIN_GAIN', () => {
    const base = makeMix();
    const mix = { ...base, score: { ...base.score, total: 80 } };
    expect(mixWorthShowing(mix, 65)).toBe(true); // gain 15 >= 15
  });
});

describe('performance', () => {
  it('finds the best DE mix for espresso in under 500ms', () => {
    const de = watersForCountry('DE');
    const start = performance.now();
    const result = findBestMix(de, espresso);
    const elapsed = performance.now() - start;
    console.log(`findBestMix(DE, espresso): ${elapsed.toFixed(2)}ms over ${de.length} candidates`);
    expect(elapsed).toBeLessThan(500);
    expect(result === null || typeof result.score.total === 'number').toBe(true);
  });
});
