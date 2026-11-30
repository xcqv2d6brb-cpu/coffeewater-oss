import type { BrewProfile, Range } from '@/data/brewing-profiles';
import { totalHardness as calcTH, alkalinity as calcAlk } from './chemistry';

export type Water = {
  id: string;
  brand: string;
  product: string;
  ca: number;
  mg: number;
  hco3: number;
  na: number;
  so4?: number;
  cl?: number;
  carbonation: 'still' | 'medium' | 'sparkling';
  countries: string[];
  retailers?: string[];
  // Regionen-Layer (nur DE): ohne availability gilt ein Wasser als national.
  availability?: 'national' | 'regional';
  regions?: string[];
  source: string;
  verifiedAt: string;
  verified?: 'high' | 'estimated';
};

export type ReasonCode =
  | 'sparkling'
  | 'sodium_high'
  | 'mg_good'
  | 'too_soft'
  | 'too_hard'
  | 'alk_low'
  | 'alk_high'
  | 'verdict_excellent'
  | 'verdict_solid'
  | 'verdict_ok';

export type ScoreReason = { code: ReasonCode; params?: Record<string, string | number> };

export type ScoreResult = {
  total: number;
  totalHardness: number;
  alkalinity: number;
  reasons: ScoreReason[];
  flags: { sparkling?: boolean; tooSalty?: boolean; outOfRange?: boolean };
};

// Zahlen fuer ICU-Platzhalter runden, bevor sie an die Reason-Params gehen.
function round0(n: number): number {
  return Number(n.toFixed(0));
}

function rangeScore(value: number, r: Range): number {
  if (value < r.min || value > r.max) return 0;
  if (value === r.ideal) return 100;
  if (value < r.ideal) return 100 * ((value - r.min) / (r.ideal - r.min));
  return 100 * ((r.max - value) / (r.max - r.ideal));
}

export function scoreWater(w: Water, p: BrewProfile): ScoreResult {
  const reasons: ScoreReason[] = [];
  const flags: ScoreResult['flags'] = {};

  if (w.carbonation !== 'still') {
    flags.sparkling = true;
    return {
      total: 0,
      totalHardness: 0,
      alkalinity: 0,
      reasons: [{ code: 'sparkling' }],
      flags,
    };
  }

  const th = calcTH(w.ca, w.mg);
  const alk = calcAlk(w.hco3);

  const sTH = rangeScore(th, p.totalHardness);
  const sAlk = rangeScore(alk, p.alkalinity);

  let sodiumPenalty = 0;
  if (w.na > p.maxSodium) {
    sodiumPenalty = Math.min(30, (w.na - p.maxSodium) * 1.5);
    flags.tooSalty = true;
    reasons.push({ code: 'sodium_high', params: { na: round0(w.na) } });
  }

  let ratioBonus = 0;
  if (p.preferMagnesium && w.mg > w.ca / 2) {
    ratioBonus = 5;
    reasons.push({ code: 'mg_good', params: { mg: round0(w.mg) } });
  }
  if (!p.preferMagnesium && w.ca > w.mg) {
    ratioBonus = 3;
  }

  if (sTH === 0) {
    flags.outOfRange = true;
    reasons.push(
      th < p.totalHardness.min
        ? { code: 'too_soft', params: { th: round0(th) } }
        : { code: 'too_hard', params: { th: round0(th) } },
    );
  }
  if (sAlk === 0) {
    flags.outOfRange = true;
    reasons.push(
      alk < p.alkalinity.min
        ? { code: 'alk_low', params: { alk: round0(alk) } }
        : { code: 'alk_high', params: { alk: round0(alk) } },
    );
  }

  const base = 0.5 * sTH + 0.5 * sAlk;
  const total = Math.max(0, Math.min(100, base + ratioBonus - sodiumPenalty));

  if (total >= 80) reasons.unshift({ code: 'verdict_excellent' });
  else if (total >= 60) reasons.unshift({ code: 'verdict_solid' });
  else if (total >= 40) reasons.unshift({ code: 'verdict_ok' });

  return { total: Math.round(total), totalHardness: th, alkalinity: alk, reasons, flags };
}
