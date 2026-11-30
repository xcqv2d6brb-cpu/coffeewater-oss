import type { BrewProfile } from '@/data/brewing-profiles';
import { scoreWater, type ScoreResult, type Water } from './scoring';

// Erlaubte Mischverhaeltnisse als Teile (nicht Prozent), in Anzeige-Reihenfolge
// fuer den Tie-Break: einfachere Verhaeltnisse zuerst.
export const MIX_RATIOS: Array<[number, number]> = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
];

// Anzeigeschwellen: eine Mischung wird nur vorgeschlagen, wenn sie absolut gut
// genug ist UND deutlich besser als die beste Einzelempfehlung. Exportiert,
// damit sie spaeter ohne Codeaenderung justiert werden koennen.
export const MIX_MIN_SCORE = 80;
export const MIX_MIN_GAIN = 15;

// Groesster Landeskatalog (DE) hat > 250 Waesser, alle Paare x alle Verhaeltnisse
// liegen dort unverkappt bei ca. 15ms. Der Cap ist eine Vorsichtsmassnahme fuer
// wachsenden Katalog: der Kandidatenpool wird vor der Paarbildung auf die N
// Waesser mit dem besten Einzel-Score begrenzt (siehe findBestMix).
const MIX_CANDIDATE_CAP = 60;

function weightedAverage(a: number, b: number, partsA: number, partsB: number): number {
  return (partsA * a + partsB * b) / (partsA + partsB);
}

function weightedAverageOptional(
  a: number | undefined,
  b: number | undefined,
  partsA: number,
  partsB: number,
): number | undefined {
  if (a === undefined || b === undefined) return undefined;
  return weightedAverage(a, b, partsA, partsB);
}

export function mixWaters(a: Water, b: Water, partsA: number, partsB: number): Water {
  const countries = a.countries.filter((c) => b.countries.includes(c));

  const mixed: Water = {
    id: `mix:${a.id}+${b.id}:${partsA}-${partsB}`,
    brand: '',
    product: '',
    ca: weightedAverage(a.ca, b.ca, partsA, partsB),
    mg: weightedAverage(a.mg, b.mg, partsA, partsB),
    hco3: weightedAverage(a.hco3, b.hco3, partsA, partsB),
    na: weightedAverage(a.na, b.na, partsA, partsB),
    carbonation: 'still',
    countries,
    source: '',
    verifiedAt: '',
  };

  const so4 = weightedAverageOptional(a.so4, b.so4, partsA, partsB);
  if (so4 !== undefined) mixed.so4 = so4;

  const cl = weightedAverageOptional(a.cl, b.cl, partsA, partsB);
  if (cl !== undefined) mixed.cl = cl;

  return mixed;
}

// Mischkandidat: still, und keine Handelsmarke, die nur in einer einzigen Kette
// steht (retailers hat genau einen Eintrag). Solche Marken sind nicht ueberall
// erhaeltlich, eine Mischung soll aber ueberall funktionieren.
// allowRegional steuert, ob regionale Waesser (nur DE) als Mischpartner
// zugelassen sind: ohne eine gueltige DE-Region im Request waeren sie fuer
// einen Teil der Nutzer gar nicht kaeuflich, deshalb Default false.
export function isMixCandidate(w: Water, allowRegional = false): boolean {
  if (w.carbonation !== 'still') return false;
  if (w.retailers && w.retailers.length === 1) return false;
  if (!allowRegional && w.availability === 'regional') return false;
  return true;
}

export type MixResult = {
  a: Water;
  b: Water;
  partsA: number;
  partsB: number;
  water: Water;
  score: ScoreResult;
};

// Rang fuer den Tie-Break: 1:1 vor 1:2/2:1 vor 1:3/3:1 (einfacher zu mischen).
function ratioRank(partsA: number, partsB: number): number {
  const diff = Math.abs(partsA - partsB);
  const total = partsA + partsB;
  if (diff === 0) return 0;
  if (total === 3) return 1; // 1:2 / 2:1
  return 2; // 1:3 / 3:1
}

function isBetter(candidate: MixResult, candidateRank: number, best: MixResult, bestRank: number): boolean {
  if (candidate.score.total !== best.score.total) return candidate.score.total > best.score.total;
  if (candidateRank !== bestRank) return candidateRank < bestRank;
  return candidate.water.id < best.water.id;
}

export type FindBestMixOptions = {
  // Regionale Waesser (nur DE) als Mischpartner zulassen. Nur setzen, wenn der
  // Request eine gueltige DE-Region traegt -- watersForCountry filtert dann
  // bereits auf Waesser, die zu dieser Region passen.
  allowRegional?: boolean;
};

// Beste Mischung ohne Anzeigeschwelle (die prueft mixWorthShowing separat).
export function findBestMix(
  candidates: Water[],
  profile: BrewProfile,
  options: FindBestMixOptions = {},
): MixResult | null {
  const { allowRegional = false } = options;
  let pool = candidates.filter((w) => isMixCandidate(w, allowRegional));
  if (pool.length < 2) return null;

  if (pool.length > MIX_CANDIDATE_CAP) {
    pool = pool
      .map((w) => ({ w, s: scoreWater(w, profile).total }))
      .sort((x, y) => y.s - x.s)
      .slice(0, MIX_CANDIDATE_CAP)
      .map(({ w }) => w);
  }

  let best: MixResult | null = null;
  let bestRank = Infinity;

  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const a = pool[i];
      const b = pool[j];
      // Zwei Abfuellungen derselben Marke stehen im Regal nicht als zwei
      // Waesser nebeneinander -- keine sinnvolle "Mischung".
      if (a.brand === b.brand) continue;
      for (const [partsA, partsB] of MIX_RATIOS) {
        const water = mixWaters(a, b, partsA, partsB);
        const score = scoreWater(water, profile);
        const rank = ratioRank(partsA, partsB);
        const candidate: MixResult = { a, b, partsA, partsB, water, score };

        if (best === null || isBetter(candidate, rank, best, bestRank)) {
          best = candidate;
          bestRank = rank;
        }
      }
    }
  }

  return best;
}

export function mixWorthShowing(mix: MixResult | null, bestSingleScore: number): boolean {
  if (!mix) return false;
  return mix.score.total >= MIX_MIN_SCORE && mix.score.total - bestSingleScore >= MIX_MIN_GAIN;
}
