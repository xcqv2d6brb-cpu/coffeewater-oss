// Amazon-Partnerlinks als Such-URLs (ToS-konform: kein Deep-Link auf ein
// konkretes Produkt/Angebot, kein Preis- oder Verfuegbarkeits-Scraping --
// wartungsfrei bei 411 Produkten). Rendert nirgends etwas, solange kein
// Partner-Tag als Env-Var gesetzt ist (siehe hasAnyAffiliateTag) -- die
// Site laeuft bis dahin nicht-kommerziell.
//
// Wichtig: NEXT_PUBLIC_-Variablen werden von Next.js zur Buildzeit textuell
// durch den jeweiligen Wert ersetzt (in Server- UND Client-Bundles). Das
// funktioniert nur bei woertlichen `process.env.NEXT_PUBLIC_X`-Ausdruecken,
// nicht bei dynamischem Property-Zugriff -- deshalb der switch statt einer
// Lookup-Tabelle mit berechneten Keys.

import type { Locale } from './i18n';

export type MarketCountry = 'DE' | 'AT' | 'FR' | 'IT' | 'ES';

const MARKETPLACE_TLD: Record<MarketCountry, string> = {
  DE: 'de',
  AT: 'de',
  FR: 'fr',
  IT: 'it',
  ES: 'es',
};

function isMarketCountry(value: string | undefined): value is MarketCountry {
  return value === 'DE' || value === 'AT' || value === 'FR' || value === 'IT' || value === 'ES';
}

// AT hat keinen eigenen Partner-Tag und nutzt amazon.de mit dem DE-Tag.
function amzTag(country: MarketCountry): string | undefined {
  const marketplace = country === 'AT' ? 'DE' : country;
  switch (marketplace) {
    case 'DE':
      return process.env.NEXT_PUBLIC_AMZ_TAG_DE;
    case 'FR':
      return process.env.NEXT_PUBLIC_AMZ_TAG_FR;
    case 'IT':
      return process.env.NEXT_PUBLIC_AMZ_TAG_IT;
    case 'ES':
      return process.env.NEXT_PUBLIC_AMZ_TAG_ES;
    default:
      return undefined;
  }
}

/**
 * true sobald mindestens ein Partner-Tag gesetzt ist. Bedingung fuer jedes
 * Affiliate-Element auf der Seite (Links, Pflichttext im Footer) -- siehe
 * auch affiliateSearchUrl/equipmentSearchUrl, die bei fehlendem Tag null
 * liefern und damit selbst schon "nichts rendern" erzwingen.
 */
export function hasAnyAffiliateTag(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_AMZ_TAG_DE ||
      process.env.NEXT_PUBLIC_AMZ_TAG_FR ||
      process.env.NEXT_PUBLIC_AMZ_TAG_IT ||
      process.env.NEXT_PUBLIC_AMZ_TAG_ES,
  );
}

const LOCALE_MARKET: Record<Locale, MarketCountry> = {
  de: 'DE',
  fr: 'FR',
  it: 'IT',
  es: 'ES',
  en: 'DE',
};

/**
 * Marktplatz-Land fuer einen Kontext. Prioritaet: explizites Land (Tool-
 * Kontext oder Wasser-Land), sonst Ableitung aus der Locale.
 */
export function marketplaceForContext({ country, locale }: { country?: string; locale: Locale }): MarketCountry {
  if (isMarketCountry(country)) return country;
  return LOCALE_MARKET[locale];
}

/**
 * Amazon-Such-URL fuer brand+product im passenden Marktplatz, oder null
 * wenn fuer diesen Marktplatz kein Partner-Tag gesetzt ist (oder country
 * kein bekannter Marktplatz ist).
 */
export function affiliateSearchUrl({
  brand,
  product,
  country,
}: {
  brand: string;
  product?: string;
  country: string;
}): string | null {
  if (!isMarketCountry(country)) return null;
  const tag = amzTag(country);
  if (!tag) return null;

  const tld = MARKETPLACE_TLD[country];
  const query = [brand, product].filter((s) => s && s.trim().length > 0).join(' ');
  return `https://www.amazon.${tld}/s?k=${encodeURIComponent(query)}&tag=${tag}`;
}

/**
 * Amazon-Such-URL fuer einen Equipment-Suchbegriff. Kein Land-Kontext bei
 * Equipment (es gehoert zu keinem bestimmten Wasser) -- Marktplatz kommt
 * ausschliesslich aus der Locale-Ableitung.
 */
export function equipmentSearchUrl({ searchTerm, locale }: { searchTerm: string; locale: Locale }): string | null {
  const country = marketplaceForContext({ locale });
  const tag = amzTag(country);
  if (!tag) return null;

  const tld = MARKETPLACE_TLD[country];
  return `https://www.amazon.${tld}/s?k=${encodeURIComponent(searchTerm)}&tag=${tag}`;
}
