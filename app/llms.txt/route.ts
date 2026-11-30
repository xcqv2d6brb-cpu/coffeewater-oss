import { getPathname } from '@/lib/routing';
import { allWaters } from '@/lib/waters';
import { PROFILES } from '@/data/brewing-profiles';

// Datei aendert sich nur, wenn Katalog oder Bruehprofile sich aendern (kein
// Build-Trigger) -- ohne dieses Flag zaehlt die Route als dynamisch, weil sie
// eine Route-Handler-Funktion ist, und wird bei jedem Request neu gerendert.
export const dynamic = 'force-static';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// Zahlwoerter fuer kleine Mengen (aktuell 4 Bruehmethoden) -- fallback auf
// die Ziffer, falls PROFILES je ueber 10 Eintraege waechst.
const COUNT_WORDS: Record<number, string> = {
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  10: 'ten',
};

function countWord(n: number): string {
  return COUNT_WORDS[n] ?? String(n);
}

// Bruehmethoden-Aufzaehlungssatz aus PROFILES abgeleitet statt hartkodiert,
// damit die Datei nicht stillschweigend veraltet, wenn eine Bruehmethode
// hinzukommt oder umbenannt wird.
function methodListText(): string {
  const labels = PROFILES.map((p) => p.label.en);
  if (labels.length <= 1) return labels.join('');
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

// Namen fuer die Laendercodes, die tatsaechlich im Katalog vorkommen (siehe
// unten). Die Menge der Laender kommt aus den Daten, nur die Anzeige-Namen
// sind hier als Lookup hinterlegt.
const COUNTRY_NAMES: Record<string, string> = {
  DE: 'Germany',
  AT: 'Austria',
  IT: 'Italy',
  ES: 'Spain',
  FR: 'France',
};

function countryList(): string {
  const codes = new Set<string>();
  for (const water of allWaters()) {
    for (const code of water.countries) codes.add(code);
  }
  return [...codes]
    .sort()
    .map((code) => COUNTRY_NAMES[code] ?? code)
    .join(', ');
}

// llms.txt-Links auf Englisch (x-default), da die Datei selbst keine
// Sprachvarianten hat -- siehe getPathname-Nutzung in app/sitemap.ts.
function url(href: Parameters<typeof getPathname>[0]['href']): string {
  return `${SITE_URL}${getPathname({ href, locale: 'en' })}`;
}

export function GET() {
  const count = allWaters().length;
  const countries = countryList();

  const methodLines = PROFILES.map(
    (profile) =>
      `- [${profile.label.en}](${url({ pathname: '/method/[method]', params: { method: profile.id } })})`,
  ).join('\n');

  const body = `# Coffeewater

> A free tool that matches bottled mineral water to your coffee brewing method, based on mineral composition.

Coffeewater scores ${count} bottled mineral waters from ${countries} against target mineral ranges (total hardness, alkalinity, sodium, magnesium) for ${countWord(PROFILES.length)} brewing methods: ${methodListText()}. Each water gets a 0-100 score per method, with mixing recommendations when no single water fits well on its own.

## Tool

- [Water finder](${url('/')}): pick a country and brewing method, get a ranked list of matching waters plus mixing recommendations.

## Brewing methods

${methodLines}

## Sitemap

- [Sitemap](${SITE_URL}/sitemap.xml): all water and method pages, in German, English, French, Italian and Spanish.
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
