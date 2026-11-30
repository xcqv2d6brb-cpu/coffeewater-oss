// Buildzeit-Ableitungen fuer die programmatischen SEO-Seiten
// (Wasser-Detailseiten, Methoden-Guides). Reine, deterministische
// Funktionen ueber die vorhandenen Daten -- kein Random, kein I/O,
// damit Next-Builds reproduzierbar bleiben.

import type { Water, ScoreResult } from './scoring';
import { scoreWater } from './scoring';
import { totalHardness, alkalinity } from './chemistry';
import { PROFILES, type BrewProfile, type Range } from '@/data/brewing-profiles';
import { allWaters } from './waters';

export type MethodScore = {
  profile: BrewProfile;
  score: ScoreResult;
};

/** Score eines Wassers fuer jede Bruehmethode, in PROFILES-Reihenfolge. */
export function scoresForWater(water: Water): MethodScore[] {
  return PROFILES.map((profile) => ({ profile, score: scoreWater(water, profile) }));
}

/** Beste Methode fuer ein Wasser (hoechster Score, erste bei Gleichstand). */
export function bestMethodScore(water: Water): MethodScore {
  const scores = scoresForWater(water);
  return scores.reduce((best, current) => (current.score.total > best.score.total ? current : best));
}

/** Score-Schwelle, ab der ein Wasser fuer die beste Methode als "gut geeignet" gilt (Meta-Beschreibung, Antwort-Satz). */
export const GOOD_SCORE_THRESHOLD = 60;

/**
 * Feste Prioritaet der "Problem"-Reasoncodes fuer Meta-Beschreibung und
 * Antwort-Satz: Haerte zuerst (dominiert den Geschmack am staerksten),
 * dann Alkalinitaet, zuletzt Natrium. sodium_high wird von scoreWater immer
 * zuerst in `reasons` gepusht, wuerde also ohne diese feste Reihenfolge den
 * eigentlichen Haerte- oder Alkalinitaetsgrund maskieren (z.B. christinen-still:
 * sodium_high UND alk_high, richtiger Grund ist die Alkalinitaet).
 * sparkling wird weiterhin unveraendert behandelt -- scoreWater liefert dafuer
 * ohnehin nur diesen einen Reasoncode.
 */
const PROBLEM_REASON_PRIORITY: readonly string[] = [
  'sparkling',
  'too_hard',
  'too_soft',
  'alk_high',
  'alk_low',
  'sodium_high',
];

/** Erster zutreffender "Problem"-Reasoncode der besten Methode, nach fester Prioritaet statt Emissions-Reihenfolge. */
export function primaryProblemReason(score: ScoreResult): ScoreResult['reasons'][number] | undefined {
  for (const code of PROBLEM_REASON_PRIORITY) {
    const found = score.reasons.find((r) => r.code === code);
    if (found) return found;
  }
  return undefined;
}

/**
 * Grund fuer ein Meta-Description- bzw. Antwort-Satz-Ergebnis, strukturiert
 * (ohne Uebersetzung) aus dem besten Score abgeleitet. `generic` deckt die
 * seltenen Faelle ab, in denen Score < 60 ist, aber kein Wert vollstaendig
 * ausserhalb der Zielspanne liegt (siehe scoreWater: sTH/sAlk beide > 0).
 */
export type GroundedReason =
  | { kind: 'good' }
  | { kind: 'th'; code: 'too_hard' | 'too_soft'; value: number; min: number; max: number }
  | { kind: 'alk'; code: 'alk_high' | 'alk_low'; value: number; min: number; max: number }
  | { kind: 'sodium'; value: number; max: number }
  | { kind: 'sparkling' }
  | { kind: 'generic'; th: number; alk: number };

export function groundedReasonFor(best: MethodScore): GroundedReason {
  if (best.score.total >= GOOD_SCORE_THRESHOLD) return { kind: 'good' };

  const reason = primaryProblemReason(best.score);
  if (!reason) {
    return { kind: 'generic', th: Math.round(best.score.totalHardness), alk: Math.round(best.score.alkalinity) };
  }

  switch (reason.code) {
    case 'too_hard':
    case 'too_soft':
      return {
        kind: 'th',
        code: reason.code,
        value: Number(reason.params?.th ?? Math.round(best.score.totalHardness)),
        min: best.profile.totalHardness.min,
        max: best.profile.totalHardness.max,
      };
    case 'alk_high':
    case 'alk_low':
      return {
        kind: 'alk',
        code: reason.code,
        value: Number(reason.params?.alk ?? Math.round(best.score.alkalinity)),
        min: best.profile.alkalinity.min,
        max: best.profile.alkalinity.max,
      };
    case 'sodium_high':
      return { kind: 'sodium', value: Number(reason.params?.na ?? 0), max: best.profile.maxSodium };
    case 'sparkling':
      return { kind: 'sparkling' };
    default:
      return { kind: 'generic', th: Math.round(best.score.totalHardness), alk: Math.round(best.score.alkalinity) };
  }
}

/** Uebersetzungsschluessel unter `waterDetail.grund.*` fuer den Kurz-Grund in der Meta-Beschreibung. */
export function grundKey(reason: GroundedReason): string {
  switch (reason.kind) {
    case 'th':
    case 'alk':
      return `grund.${reason.code}`;
    case 'sodium':
      return 'grund.sodium_high';
    case 'sparkling':
      return 'grund.sparkling';
    case 'generic':
      return 'grund.generic';
    case 'good':
      return '';
  }
}

/** Uebersetzungsschluessel unter `waterDetail.answer.*` fuer den sichtbaren Antwort-Satz. */
export function answerKey(reason: GroundedReason): string {
  switch (reason.kind) {
    case 'good':
      return 'answer.good';
    case 'th':
      return 'answer.poorTH';
    case 'alk':
      return 'answer.poorAlk';
    case 'sodium':
      return 'answer.poorSodium';
    case 'sparkling':
      return 'answer.poorSparkling';
    case 'generic':
      return 'answer.poorGeneric';
  }
}

/** ICU-Platzhalter fuer den Antwort-Satz, passend zur jeweiligen `answerKey`-Vorlage. */
export function answerParams(
  reason: GroundedReason,
  ctx: { method: string; score: number; brand: string; product: string },
): Record<string, string | number> {
  switch (reason.kind) {
    case 'good':
      return { method: ctx.method, score: ctx.score };
    case 'th':
    case 'alk':
      return { method: ctx.method, value: reason.value, min: reason.min, max: reason.max };
    case 'sodium':
      return { method: ctx.method, value: reason.value, max: reason.max };
    case 'sparkling':
      // Kein `method`: bestMethodScore waehlt bei Sprudelwasser willkuerlich
      // die erste Bruehmethode, da alle Scores 0 sind (siehe scoreWater) --
      // die Methode zu nennen waere daher falsch, nicht nur nutzlos.
      return { name: `${ctx.brand} ${ctx.product}`.trim() };
    case 'generic':
      return { method: ctx.method, th: reason.th, alk: reason.alk };
  }
}

export type VerdictBand = 'excellent' | 'solid' | 'weak';

/** Score-Band fuer den Verdict-Text: >=80 excellent, 50-79 solid, <50 weak. */
export function verdictBand(score: number): VerdictBand {
  if (score >= 80) return 'excellent';
  if (score >= 50) return 'solid';
  return 'weak';
}

/** Einfacher, deterministischer String-Hash (FNV-artig) -- kein Random. */
export function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Waehlt deterministisch eine von `variantCount` Textvarianten je Wasser-id. */
export function verdictVariant(waterId: string, variantCount: number): number {
  if (variantCount <= 0) return 0;
  return hashString(waterId) % variantCount;
}

export type SimilarWater = { water: Water; distanceTH: number; distanceAlk: number };

/**
 * 4 aehnlichste Wasser: gleicher Land-Overlap, minimale Distanz
 * sqrt((dTH)^2 + (dAlk)^2). Schliesst das Wasser selbst aus.
 */
export function similarWaters(water: Water, pool: Water[] = allWaters(), count = 4): Water[] {
  const targetTH = totalHardness(water.ca, water.mg);
  const targetAlk = alkalinity(water.hco3);

  return pool
    .filter((w) => w.id !== water.id && w.countries.some((c) => water.countries.includes(c)))
    .map((w) => {
      const dTH = totalHardness(w.ca, w.mg) - targetTH;
      const dAlk = alkalinity(w.hco3) - targetAlk;
      return { water: w, distance: Math.sqrt(dTH * dTH + dAlk * dAlk) };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
    .map((entry) => entry.water);
}

export type CountryTopEntry = { water: Water; score: ScoreResult };

/** Top-N Wasser eines Landes fuer eine Bruehmethode, absteigend nach Score. */
export function topWatersForCountry(
  country: string,
  profile: BrewProfile,
  pool: Water[] = allWaters(),
  limit = 10,
): CountryTopEntry[] {
  return pool
    .filter((w) => w.countries.includes(country))
    .map((w) => ({ water: w, score: scoreWater(w, profile) }))
    .sort((a, b) => b.score.total - a.score.total)
    .slice(0, limit);
}

/** Laender, fuer die die Methoden-Guides Top-10-Listen zeigen. */
export const SEO_COUNTRIES = ['DE', 'AT', 'IT', 'ES', 'FR'] as const;
export type SeoCountry = (typeof SEO_COUNTRIES)[number];

/** Umschliessende Spanne mehrerer Ranges, z.B. min/max ueber alle Methoden. */
export function unionRange(ranges: Range[]): { min: number; max: number } {
  return {
    min: Math.min(...ranges.map((r) => r.min)),
    max: Math.max(...ranges.map((r) => r.max)),
  };
}

/**
 * Skalen-Achse etwas breiter als die Zielspanne, damit die Zone (falls
 * vorhanden) als Band innerhalb der Skala sichtbar ist. Gleiche Formel wie
 * in WaterCard, hier geteilt fuer Wasser- und Methoden-Detailseiten.
 */
export function paddedAxis(r: { min: number; max: number }, padRatio = 0.35): { min: number; max: number } {
  const span = r.max - r.min || 1;
  const pad = span * padRatio;
  return { min: Math.max(0, Math.round(r.min - pad)), max: Math.round(r.max + pad) };
}
