import { describe, it, expect } from 'vitest';
import { allWaters, watersForCountry, filterWaters } from '@/lib/waters';
import { isDeRegion } from '@/lib/regions';
import type { Water } from '@/lib/scoring';

describe('waters loader', () => {
  it('loads at least 30 waters', () => {
    expect(allWaters().length).toBeGreaterThanOrEqual(30);
  });

  it('filters by country', () => {
    const de = watersForCountry('DE');
    expect(de.length).toBeGreaterThan(0);
    expect(de.every((w) => w.countries.includes('DE'))).toBe(true);
  });

  it('filters by retailer when provided', () => {
    const lidl = watersForCountry('DE', ['lidl']);
    expect(lidl.length).toBeGreaterThan(0);
    expect(lidl.every((w) => w.retailers?.includes('lidl'))).toBe(true);
  });

  it('filters by retailer regardless of casing (query and data)', () => {
    const lower = watersForCountry('AT', ['billa']);
    const upper = watersForCountry('AT', ['BILLA']);
    const mixed = watersForCountry('AT', ['Billa']);
    expect(lower.length).toBeGreaterThan(0);
    expect(upper.length).toBe(lower.length);
    expect(mixed.length).toBe(lower.length);
    expect(upper.map((w) => w.id).sort()).toEqual(lower.map((w) => w.id).sort());
  });

  it('IT has multiple waters', () => {
    expect(watersForCountry('IT').length).toBeGreaterThanOrEqual(5);
  });

  it('ES has multiple waters', () => {
    expect(watersForCountry('ES').length).toBeGreaterThanOrEqual(5);
  });
});

describe('waters data quality', () => {
  const waters = allWaters();

  it('ids are unique', () => {
    const ids = waters.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('mineral values are plausible', () => {
    for (const w of waters) {
      expect(w.ca, `${w.id} ca`).toBeGreaterThanOrEqual(0);
      expect(w.ca, `${w.id} ca`).toBeLessThanOrEqual(700);
      expect(w.mg, `${w.id} mg`).toBeGreaterThanOrEqual(0);
      expect(w.mg, `${w.id} mg`).toBeLessThanOrEqual(1200);
      expect(w.hco3, `${w.id} hco3`).toBeGreaterThanOrEqual(0);
      expect(w.hco3, `${w.id} hco3`).toBeLessThanOrEqual(5000);
      expect(w.na, `${w.id} na`).toBeGreaterThanOrEqual(0);
      expect(w.na, `${w.id} na`).toBeLessThanOrEqual(2000);
    }
  });

  it('every water has carbonation, countries and source', () => {
    for (const w of waters) {
      expect(['still', 'medium', 'sparkling'], `${w.id} carbonation`).toContain(w.carbonation);
      expect(w.countries.length, `${w.id} countries`).toBeGreaterThan(0);
      expect(w.source.length, `${w.id} source`).toBeGreaterThan(0);
    }
  });

  it('all retailers in the data are lowercase', () => {
    for (const w of waters) {
      for (const r of w.retailers ?? []) {
        expect(r, `${w.id} retailer "${r}"`).toBe(r.toLowerCase());
      }
    }
  });
});

describe('region filter', () => {
  const base = {
    product: 'Test',
    ca: 50,
    mg: 10,
    hco3: 150,
    na: 5,
    carbonation: 'still' as const,
    source: 'https://example.com',
    verifiedAt: '2026-01-01',
  };
  const fixtures: Water[] = [
    { ...base, id: 'nat', brand: 'National', countries: ['DE'], retailers: ['rewe'], availability: 'national' },
    { ...base, id: 'reg-be', brand: 'RegBE', countries: ['DE'], retailers: ['rewe'], availability: 'regional', regions: ['BE', 'BB'] },
    { ...base, id: 'reg-by', brand: 'RegBY', countries: ['DE'], retailers: ['rewe'], availability: 'regional', regions: ['BY'] },
    { ...base, id: 'legacy', brand: 'Legacy', countries: ['DE'], retailers: ['rewe'] },
    { ...base, id: 'at-water', brand: 'Austria', countries: ['AT'], retailers: ['spar'] },
  ];

  it('behaelt nationale und passende regionale, wirft fremde regionale raus', () => {
    const ids = filterWaters(fixtures, 'DE', undefined, 'BE').map((w) => w.id);
    expect(ids).toContain('nat');
    expect(ids).toContain('reg-be');
    expect(ids).not.toContain('reg-by');
  });

  it('behandelt Waesser ohne availability als national (Uebergangsregel)', () => {
    const ids = filterWaters(fixtures, 'DE', undefined, 'BE').map((w) => w.id);
    expect(ids).toContain('legacy');
  });

  it('ohne region bleibt alles beim Alten', () => {
    expect(filterWaters(fixtures, 'DE').map((w) => w.id)).toEqual(['nat', 'reg-be', 'reg-by', 'legacy']);
  });

  it('unbekannter Regions-Code wird ignoriert', () => {
    expect(filterWaters(fixtures, 'DE', undefined, 'XX')).toHaveLength(4);
  });

  it('region wirkt nur fuer DE', () => {
    expect(filterWaters(fixtures, 'AT', undefined, 'BE').map((w) => w.id)).toEqual(['at-water']);
  });

  it('kombiniert mit retailer-Filter', () => {
    const ids = filterWaters(fixtures, 'DE', ['rewe'], 'BY').map((w) => w.id);
    expect(ids).toEqual(['nat', 'reg-by', 'legacy']);
  });
});

describe('availability data quality', () => {
  const waters = allWaters();

  it('availability und regions sind konsistent', () => {
    for (const w of waters) {
      if (w.availability !== undefined) {
        expect(['national', 'regional'], `${w.id} availability`).toContain(w.availability);
        expect(w.countries, `${w.id}: availability nur fuer DE-Waesser`).toContain('DE');
      }
      if (w.availability === 'regional') {
        expect(w.regions?.length, `${w.id}: regional braucht regions`).toBeTruthy();
        for (const r of w.regions ?? []) {
          expect(isDeRegion(r), `${w.id} region "${r}"`).toBe(true);
        }
      } else {
        expect(w.regions, `${w.id}: regions nur bei availability regional`).toBeUndefined();
      }
    }
  });

  it('jedes DE-Wasser ist klassifiziert', () => {
    for (const w of waters.filter((x) => x.countries.includes('DE'))) {
      expect(w.availability, `${w.id} availability fehlt`).toBeDefined();
    }
  });
});
