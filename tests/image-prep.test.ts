import { describe, it, expect } from 'vitest';
import { targetDimensions, SCAN_MAX_DIMENSION } from '@/lib/image-prep';

describe('targetDimensions', () => {
  it('laesst kleine Bilder unveraendert', () => {
    expect(targetDimensions(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it('skaliert Querformat auf maxDim an der langen Kante', () => {
    expect(targetDimensions(4000, 3000)).toEqual({ width: 1600, height: 1200 });
  });
  it('skaliert Hochformat auf maxDim an der langen Kante', () => {
    expect(targetDimensions(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });
  it('rundet auf ganze Pixel', () => {
    const { width, height } = targetDimensions(3024, 4032);
    expect(width).toBe(1200);
    expect(height).toBe(SCAN_MAX_DIMENSION);
  });
  it('akzeptiert eigenes maxDim', () => {
    expect(targetDimensions(2000, 1000, 500)).toEqual({ width: 500, height: 250 });
  });
});
