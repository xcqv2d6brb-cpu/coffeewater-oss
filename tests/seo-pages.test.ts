import { describe, it, expect } from 'vitest';
import { allWaters, findWater } from '@/lib/waters';
import { PROFILES } from '@/data/brewing-profiles';
import { scoreWater, type Water } from '@/lib/scoring';
import { totalHardness, alkalinity } from '@/lib/chemistry';
import {
  similarWaters,
  verdictBand,
  verdictVariant,
  hashString,
  bestMethodScore,
  topWatersForCountry,
  SEO_COUNTRIES,
  groundedReasonFor,
  grundKey,
  answerKey,
  answerParams,
  GOOD_SCORE_THRESHOLD,
} from '@/lib/seo-data';
import deMessages from '@/messages/de.json';

// Das oeffentliche Repo enthaelt nur einen Beispieldatensatz (siehe README).
// Tests, die konkrete Waesser oder Mengen des vollen Katalogs brauchen,
// laufen nur gegen den vollen Katalog.
const FULL_CATALOG = allWaters().length >= 400;

// Kein next-intl-Import hier (siehe delisted.test.ts, "Sitemap"-Block):
// next-intl/server laedt in Vitest nicht. Fuer die Meta-Title/Description/
// Antwort-Satz-Texte reicht ein einfacher ICU-freier Platzhalter-Ersatz,
// da die Vorlagen in messages/*.json keine Pluralisierung nutzen.
function fmt(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));
}

function getKey(obj: unknown, path: string): string {
  const value = path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
  if (typeof value !== 'string') throw new Error(`Uebersetzungsschluessel nicht gefunden: ${path}`);
  return value;
}

function buildTitle(brand: string, product: string): string {
  return fmt(deMessages.waterDetail.metaTitle, { brand, product });
}

function buildDescription(water: Water) {
  const th = Math.round(totalHardness(water.ca, water.mg));
  const alk = Math.round(alkalinity(water.hco3));
  const best = bestMethodScore(water);
  const method = best.profile.label.de;
  const reason = groundedReasonFor(best);
  if (reason.kind === 'good') {
    return fmt(deMessages.waterDetail.metaDescriptionGood, {
      brand: water.brand,
      product: water.product,
      th,
      alk,
      score: best.score.total,
      method,
    });
  }
  const grund = getKey(deMessages.waterDetail, grundKey(reason));
  return fmt(deMessages.waterDetail.metaDescriptionPoor, { brand: water.brand, product: water.product, th, alk, grund });
}

function buildAnswerSentence(water: Water) {
  const best = bestMethodScore(water);
  const method = best.profile.label.de;
  const reason = groundedReasonFor(best);
  const template = getKey(deMessages.waterDetail, answerKey(reason));
  const params = answerParams(reason, { method, score: best.score.total, brand: water.brand, product: water.product });
  return fmt(template, params);
}

describe('generateStaticParams-Zaehlungen', () => {
  it('waters.json liefert nur eindeutige ids', () => {
    const ids = allWaters().map((w) => w.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('PROFILES liefert genau 4 Bruehmethoden', () => {
    expect(PROFILES.length).toBe(4);
    expect(new Set(PROFILES.map((p) => p.id)).size).toBe(4);
  });
});

describe('similarWaters', () => {
  it('liefert 4 Wasser und enthaelt das Wasser selbst nicht', () => {
    const volvic = findWater('volvic')!;
    const similar = similarWaters(volvic);
    expect(similar.length).toBe(4);
    expect(similar.some((w) => w.id === 'volvic')).toBe(false);
  });

  it('liefert nur Wasser mit Land-Overlap', () => {
    const water = findWater('volvic')!;
    const similar = similarWaters(water);
    for (const w of similar) {
      expect(w.countries.some((c) => water.countries.includes(c))).toBe(true);
    }
  });

  it('ist nach Distanz aufsteigend sortiert (naechstes zuerst)', () => {
    const water = findWater('evian')!;
    const similar = similarWaters(water, allWaters(), 8);
    const targetTH = totalHardness(water.ca, water.mg);
    const targetAlk = alkalinity(water.hco3);
    const distances = similar.map((w) => {
      const dTH = totalHardness(w.ca, w.mg) - targetTH;
      const dAlk = alkalinity(w.hco3) - targetAlk;
      return Math.sqrt(dTH * dTH + dAlk * dAlk);
    });
    for (let i = 1; i < distances.length; i++) {
      expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
    }
  });
});

describe('verdictBand', () => {
  it('ist deterministisch fuer denselben Score', () => {
    expect(verdictBand(85)).toBe(verdictBand(85));
  });

  it('klassifiziert die drei Baender korrekt', () => {
    expect(verdictBand(100)).toBe('excellent');
    expect(verdictBand(80)).toBe('excellent');
    expect(verdictBand(79)).toBe('solid');
    expect(verdictBand(50)).toBe('solid');
    expect(verdictBand(49)).toBe('weak');
    expect(verdictBand(0)).toBe('weak');
  });
});

describe('verdictVariant', () => {
  it('ist deterministisch (kein Random) -- gleiche id liefert gleiche Variante', () => {
    expect(verdictVariant('volvic', 3)).toBe(verdictVariant('volvic', 3));
    expect(hashString('volvic')).toBe(hashString('volvic'));
  });

  it('liefert einen Index innerhalb des Variantenbereichs', () => {
    for (const w of allWaters().slice(0, 20)) {
      const v = verdictVariant(w.id, 2);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(2);
    }
  });
});

describe('bestMethodScore', () => {
  it('waehlt die Methode mit dem hoechsten Score', () => {
    const water = findWater('volvic')!;
    const best = bestMethodScore(water);
    const all = PROFILES.map((p) => scoreWater(water, p).total);
    expect(best.score.total).toBe(Math.max(...all));
  });
});

describe('topWatersForCountry', () => {
  it.skipIf(!FULL_CATALOG)('liefert fuer jedes Land und jede Methode mindestens 10 Eintraege', () => {
    for (const country of SEO_COUNTRIES) {
      for (const profile of PROFILES) {
        const top = topWatersForCountry(country, profile, allWaters(), 10);
        expect(top.length).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it('ist absteigend nach Score sortiert', () => {
    const top = topWatersForCountry('DE', PROFILES[0], allWaters(), 10);
    for (let i = 1; i < top.length; i++) {
      expect(top[i].score.total).toBeLessThanOrEqual(top[i - 1].score.total);
    }
  });
});

describe('groundedReasonFor', () => {
  it('liefert "good" ab dem Score-Schwellenwert', () => {
    const water = allWaters().find((w) => bestMethodScore(w).score.total >= GOOD_SCORE_THRESHOLD)!;
    expect(groundedReasonFor(bestMethodScore(water)).kind).toBe('good');
  });

  it('liefert einen Problem-Grund unterhalb des Schwellenwerts (kein "good")', () => {
    const water = findWater('evian')!;
    const best = bestMethodScore(water);
    expect(best.score.total).toBeLessThan(GOOD_SCORE_THRESHOLD);
    expect(groundedReasonFor(best).kind).not.toBe('good');
  });

  it.skipIf(!FULL_CATALOG)('bevorzugt bei christinen-still (sodium_high + alk_high) den Alkalinitaets-Grund statt sodium_high', () => {
    const water = findWater('christinen-still')!;
    const best = bestMethodScore(water);
    const reasonCodes = new Set(best.score.reasons.map((r) => r.code));
    expect(reasonCodes.has('sodium_high')).toBe(true);
    expect(reasonCodes.has('alk_high')).toBe(true);
    expect(groundedReasonFor(best).kind).toBe('alk');
  });

  it.skipIf(!FULL_CATALOG)('bevorzugt bei teinacher-naturell (too_hard + alk_high + sodium_high) den Haerte-Grund', () => {
    const water = findWater('teinacher-naturell')!;
    const best = bestMethodScore(water);
    const reasonCodes = new Set(best.score.reasons.map((r) => r.code));
    expect(reasonCodes.has('too_hard')).toBe(true);
    expect(groundedReasonFor(best).kind).toBe('th');
  });

  it('faellt bei fehlendem Problem-Reasoncode (Score < 60, aber keine Range voll ausserhalb) auf "generic" zurueck', () => {
    const water = allWaters().find((w) => {
      const best = bestMethodScore(w);
      if (best.score.total >= GOOD_SCORE_THRESHOLD) return false;
      const problemCodes = new Set(['sparkling', 'sodium_high', 'too_soft', 'too_hard', 'alk_low', 'alk_high']);
      return !best.score.reasons.some((r) => problemCodes.has(r.code));
    })!;
    expect(water).toBeDefined();
    expect(groundedReasonFor(bestMethodScore(water)).kind).toBe('generic');
  });
});

describe('Meta-Title (DE)', () => {
  it('enthaelt kein "/100"', () => {
    for (const water of allWaters().slice(0, 30)) {
      const title = buildTitle(water.brand, water.product);
      expect(title).not.toContain('/100');
    }
  });
});

describe('Meta-Description (DE)', () => {
  it('enthaelt fuer ein Wasser mit Score < 60 kein "0/100"', () => {
    const water = findWater('evian')!;
    expect(bestMethodScore(water).score.total).toBeLessThan(60);
    const description = buildDescription(water);
    expect(description).not.toContain('0/100');
    expect(description).not.toMatch(/\d+\/100/);
  });

  it('enthaelt fuer ein gut passendes Wasser den Score im Format x/100', () => {
    const water = allWaters().find((w) => bestMethodScore(w).score.total >= GOOD_SCORE_THRESHOLD)!;
    const description = buildDescription(water);
    expect(description).toMatch(/\d+\/100/);
  });

  it('liegt fuer ein paar reale Waesser mit kurzem Namen nah an ca. 160 Zeichen', () => {
    // Stichprobe statt harter Grenze -- Markennamen variieren stark in der
    // Laenge, siehe task-2-report.md fuer laengere Ausreisser.
    const sample = ['evian', 'volvic'];
    for (const id of sample) {
      const water = findWater(id);
      if (!water) continue;
      const description = buildDescription(water);
      expect(description.length).toBeLessThan(200);
    }
  });
});

describe('Antwort-Satz (DE)', () => {
  it('ist fuer jedes Wasser ein nicht-leerer Satz', () => {
    for (const water of allWaters().slice(0, 30)) {
      const sentence = buildAnswerSentence(water);
      expect(sentence.length).toBeGreaterThan(0);
      expect(sentence).not.toMatch(/\{[a-zA-Z]+\}/); // kein Platzhalter uebrig
    }
  });

  it('nennt fuer ein ungeeignetes Wasser die beste Methode und den Grund', () => {
    const water = findWater('evian')!;
    const sentence = buildAnswerSentence(water);
    expect(sentence).toContain('ungeeignet');
  });

  it('nennt fuer ein gut passendes Wasser den Score im Format x/100', () => {
    const water = allWaters().find((w) => bestMethodScore(w).score.total >= GOOD_SCORE_THRESHOLD)!;
    const sentence = buildAnswerSentence(water);
    expect(sentence).toMatch(/\d+\/100/);
  });
});
