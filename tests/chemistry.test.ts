import { describe, it, expect } from 'vitest';
import { totalHardness, alkalinity, mgLToDH, ppmCaCO3ToDH } from '@/lib/chemistry';

describe('chemistry conversions', () => {
  it('computes total hardness in ppm CaCO3 from Ca + Mg in mg/L', () => {
    // Volvic: Ca 11.5, Mg 8.0 -> TH = 2.5*11.5 + 4.1*8 = 28.75 + 32.8 = 61.55
    expect(totalHardness(11.5, 8.0)).toBeCloseTo(61.55, 1);
  });

  it('computes alkalinity in ppm CaCO3 from bicarbonate mg/L', () => {
    // HCO3 71 -> Alk = 71 / 1.22 = ~58.2
    expect(alkalinity(71)).toBeCloseTo(58.2, 1);
  });

  it('converts mg/L Ca to °dH', () => {
    expect(mgLToDH(71.4, 'ca')).toBeCloseTo(10, 1);
  });

  it('converts ppm CaCO3 to °dH', () => {
    expect(ppmCaCO3ToDH(178.5)).toBeCloseTo(10, 1);
  });
});
