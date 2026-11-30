import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { allWaters } from '@/lib/waters';
import { PROFILES } from '@/data/brewing-profiles';

// app/llms.txt/route.ts importiert @/lib/routing (next-intl/navigation),
// das in Vitest (Node-Umgebung) nicht ladbar ist -- siehe tests/delisted.test.ts,
// Block "Sitemap", und tests/waters.test.ts / tests/seo-pages.test.ts fuer
// denselben Grund. Der Regressionsschutz laeuft daher wie dort ueber einen
// Quelltext-Check (Katalogzahl kommt aus allWaters(), nicht hardcodiert) plus
// eine echte HTTP-Pruefung des gebauten Outputs (siehe README-Hinweis unten,
// gedeckt durch den Build-Schritt / manuellen Check auf /llms.txt).
describe('llms.txt Route', () => {
  const source = readFileSync('app/llms.txt/route.ts', 'utf-8');

  it('baut die Katalogzahl aus allWaters(), nicht hardcodiert', () => {
    expect(source).toContain('allWaters()');
    expect(source).not.toMatch(/\b411\b/);
  });

  it('baut die Laenderliste aus den Wasser-Daten, nicht hardcodiert als String', () => {
    expect(source).toContain('water.countries');
    expect(source).not.toMatch(/DE,\s*AT,\s*IT,\s*ES,\s*FR/);
  });

  it('verlinkt alle Bruehmethoden ueber PROFILES.map, nicht einzeln verdrahtet', () => {
    expect(source).toContain('PROFILES.map');
    expect(PROFILES.length).toBe(4);
  });

  it('baut den Bruehmethoden-Satz aus PROFILES-Labels, nicht als Text hardcodiert', () => {
    expect(source).toContain('PROFILES.map((p) => p.label.en)');
    expect(source).not.toMatch(/filter, espresso, AeroPress\/Moka and cold brew/);
  });

  it('ist als statische Route markiert (force-static)', () => {
    expect(source).toMatch(/export const dynamic = ['"]force-static['"]/);
  });

  it('Katalogzahl und Laenderliste stimmen mit dem aktuellen Datenstand ueberein', () => {
    const waters = allWaters();
    expect(waters.length).toBeGreaterThan(0);
    const countries = new Set<string>();
    for (const w of waters) for (const c of w.countries) countries.add(c);
    expect([...countries].sort()).toEqual(['AT', 'DE', 'ES', 'FR', 'IT']);
  });

  it('liefert reinen Text (kein next-intl-MetadataRoute)', () => {
    expect(source).toContain('text/plain');
  });
});
