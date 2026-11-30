import { describe, it, expect } from 'vitest';
import { scoreWater, type Water } from '@/lib/scoring';
import { PROFILES } from '@/data/brewing-profiles';

const filter = PROFILES.find(p => p.id === 'filter')!;

const volvic: Water = {
  id: 'volvic', brand: 'Volvic', product: 'Naturelle',
  ca: 11.5, mg: 8.0, hco3: 71, na: 11.6, carbonation: 'still',
  countries: ['DE','FR','IT','ES','AT'], source: '', verifiedAt: '2026-01-01',
};

const evian: Water = {
  id: 'evian', brand: 'Evian', product: 'Natural',
  ca: 80, mg: 26, hco3: 360, na: 6.5, carbonation: 'still',
  countries: ['DE','FR','IT','ES','AT'], source: '', verifiedAt: '2026-01-01',
};

const sanPellegrino: Water = {
  id: 'pellegrino', brand: 'San Pellegrino', product: '',
  ca: 178, mg: 53, hco3: 219, na: 33.7, carbonation: 'sparkling',
  countries: ['IT','DE','FR','ES','AT'], source: '', verifiedAt: '2026-01-01',
};

describe('scoreWater', () => {
  it('rejects sparkling water with score 0', () => {
    expect(scoreWater(sanPellegrino, filter).total).toBe(0);
  });

  it('scores Volvic moderately for filter (low TH but balanced)', () => {
    const r = scoreWater(volvic, filter);
    expect(r.total).toBeGreaterThan(40);
    expect(r.total).toBeLessThan(80);
  });

  it('scores Evian poorly for filter (alkalinity way too high)', () => {
    const r = scoreWater(evian, filter);
    expect(r.total).toBeLessThan(40);
    expect(r.reasons.some(x => x.code === 'alk_high')).toBe(true);
  });

  it('returns reasons array with at least one reason code', () => {
    const r = scoreWater(volvic, filter);
    expect(r.reasons.length).toBeGreaterThan(0);
    expect(typeof r.reasons[0].code).toBe('string');
  });

  it('rejects sparkling water with a single sparkling reason code and no params', () => {
    const r = scoreWater(sanPellegrino, filter);
    expect(r.reasons).toEqual([{ code: 'sparkling' }]);
  });

  it('flags high sodium with a rounded na param', () => {
    // Espresso maxSodium = 25, San Pellegrino would trigger sparkling first,
    // so use a still water with high sodium instead.
    const saltyStill: Water = {
      id: 'salty', brand: 'Salty', product: 'Still',
      ca: 80, mg: 26, hco3: 360, na: 45.6, carbonation: 'still',
      countries: ['DE'], source: '', verifiedAt: '2026-01-01',
    };
    const r = scoreWater(saltyStill, filter);
    const reason = r.reasons.find(x => x.code === 'sodium_high');
    expect(reason).toBeDefined();
    expect(reason?.params).toEqual({ na: 46 });
  });

  it('flags good magnesium ratio with a rounded mg param', () => {
    const r = scoreWater(volvic, filter);
    const reason = r.reasons.find(x => x.code === 'mg_good');
    expect(reason).toBeDefined();
    expect(reason?.params).toEqual({ mg: 8 });
  });

  it('adds a verdict code based on total score', () => {
    const r = scoreWater(volvic, filter);
    expect(['verdict_excellent', 'verdict_solid', 'verdict_ok']).toContain(r.reasons[0].code);
  });
});
