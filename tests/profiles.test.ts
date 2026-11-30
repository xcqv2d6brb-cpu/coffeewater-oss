import { describe, it, expect } from 'vitest';
import { PROFILES } from '@/data/brewing-profiles';

describe('brewing profiles', () => {
  it('has exactly 4 profiles', () => {
    expect(PROFILES).toHaveLength(4);
  });
  it('each profile has min < ideal < max for both ranges', () => {
    for (const p of PROFILES) {
      expect(p.totalHardness.min).toBeLessThan(p.totalHardness.ideal);
      expect(p.totalHardness.ideal).toBeLessThan(p.totalHardness.max);
      expect(p.alkalinity.min).toBeLessThan(p.alkalinity.ideal);
      expect(p.alkalinity.ideal).toBeLessThan(p.alkalinity.max);
    }
  });
});
