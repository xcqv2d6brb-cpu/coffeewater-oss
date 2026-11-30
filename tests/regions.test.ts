import { describe, it, expect } from 'vitest';
import { DE_REGION_CODES, DE_REGION_LABELS, isDeRegion } from '@/lib/regions';

describe('regions', () => {
  it('kennt genau die 16 Bundeslaender', () => {
    expect(DE_REGION_CODES).toHaveLength(16);
    expect(new Set(DE_REGION_CODES).size).toBe(16);
    expect(DE_REGION_CODES).toContain('BE');
    expect(DE_REGION_CODES).toContain('BW');
  });

  it('hat ein Label fuer jeden Code', () => {
    for (const c of DE_REGION_CODES) {
      expect(DE_REGION_LABELS[c], c).toBeTruthy();
    }
    expect(DE_REGION_LABELS.BE).toBe('Berlin');
    expect(DE_REGION_LABELS.BW).toBe('Baden-Württemberg');
  });

  it('isDeRegion validiert Codes', () => {
    expect(isDeRegion('BE')).toBe(true);
    expect(isDeRegion('XX')).toBe(false);
    expect(isDeRegion('be')).toBe(false);
    expect(isDeRegion('')).toBe(false);
  });
});
