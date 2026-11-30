import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { findDelisted, allDelisted } from '@/lib/delisted';
import { allWaters } from '@/lib/waters';

// Im oeffentlichen Repo ist data/delisted.json leer (Beispieldatensatz).
const HAS_DELISTED = allDelisted().length > 0;

describe('findDelisted', () => {
  it.skipIf(!HAS_DELISTED)('liefert Tip Erbeskopf mit den archivierten Mineralwerten', () => {
    const water = findDelisted('tip-natuerliches-mineralwasser-erbeskopf-quelle-naturell');
    expect(water).toBeDefined();
    expect(water?.ca).toBe(14);
    expect(water?.mg).toBe(8);
    expect(water?.hco3).toBe(74);
  });

  it('liefert undefined fuer unbekannte ids', () => {
    expect(findDelisted('does-not-exist')).toBeUndefined();
  });
});

describe('allDelisted', () => {
  it.skipIf(!HAS_DELISTED)('liefert alle 5 eingestellten Waesser mit Grund-Code', () => {
    const delisted = allDelisted();
    expect(delisted.length).toBe(5);
    for (const w of delisted) {
      expect(['discontinued', 'unverified']).toContain(w.delistedNote);
      expect(typeof w.delistedAt).toBe('string');
    }
  });
});

describe('Katalog-Trennung', () => {
  it('keine delisted-id kommt in data/waters.json vor', () => {
    const activeIds = new Set(allWaters().map((w) => w.id));
    for (const w of allDelisted()) {
      expect(activeIds.has(w.id)).toBe(false);
    }
  });
});

describe('Sitemap', () => {
  // app/sitemap.ts importiert next-intl/navigation (react-client), das in
  // Vitest (Node-Umgebung, kein Next-Runtime-Kontext) nicht ladbar ist --
  // siehe tests/waters.test.ts und tests/seo-pages.test.ts, die aus demselben
  // Grund ebenfalls nicht app/sitemap.ts importieren. Der Regressionsschutz
  // laeuft daher in zwei Schritten: sitemap.ts baut Wasser-URLs ausschliesslich
  // aus allWaters() (Quelltext-Check hier), und allWaters() enthaelt laut
  // "Katalog-Trennung" oben keine delisted-id -- zusammen also keine
  // delisted-id in der Sitemap.
  it('baut Wasser-Eintraege ausschliesslich aus allWaters(), nicht aus delisted-Daten', () => {
    const source = readFileSync('app/sitemap.ts', 'utf-8');
    expect(source).toContain('allWaters()');
    expect(source).not.toMatch(/delisted/i);
  });
});
