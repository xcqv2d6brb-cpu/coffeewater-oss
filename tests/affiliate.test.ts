import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  affiliateSearchUrl,
  equipmentSearchUrl,
  marketplaceForContext,
  hasAnyAffiliateTag,
} from '@/lib/affiliate';

const ENV_KEYS = [
  'NEXT_PUBLIC_AMZ_TAG_DE',
  'NEXT_PUBLIC_AMZ_TAG_FR',
  'NEXT_PUBLIC_AMZ_TAG_IT',
  'NEXT_PUBLIC_AMZ_TAG_ES',
] as const;

let saved: Record<string, string | undefined>;

beforeEach(() => {
  saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe('hasAnyAffiliateTag', () => {
  it('ist false, wenn kein Tag gesetzt ist', () => {
    expect(hasAnyAffiliateTag()).toBe(false);
  });

  it('ist true, sobald mindestens ein Tag gesetzt ist', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_ES = 'test-21';
    expect(hasAnyAffiliateTag()).toBe(true);
  });
});

describe('affiliateSearchUrl -- ohne Tag', () => {
  it('liefert null, wenn fuer den Marktplatz kein Tag gesetzt ist', () => {
    const url = affiliateSearchUrl({ brand: 'Volvic', product: 'Naturelle', country: 'DE' });
    expect(url).toBeNull();
  });

  it('liefert null fuer einen unbekannten Laendercode', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_DE = 'test-21';
    const url = affiliateSearchUrl({ brand: 'Volvic', product: 'Naturelle', country: 'US' });
    expect(url).toBeNull();
  });
});

describe('affiliateSearchUrl -- mit Tag', () => {
  it('baut die URL mit korrektem Marktplatz, Query-Encoding und Tag', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_DE = 'test-21';
    const url = affiliateSearchUrl({ brand: 'Volvic', product: 'Naturelle', country: 'DE' });
    expect(url).toBe('https://www.amazon.de/s?k=Volvic%20Naturelle&tag=test-21');
  });

  it('kodiert Sonderzeichen im Suchbegriff korrekt', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_FR = 'test-21';
    const url = affiliateSearchUrl({ brand: 'Évian & Cie', product: 'Naturelle 1,5L', country: 'FR' });
    expect(url).toBe(
      `https://www.amazon.fr/s?k=${encodeURIComponent('Évian & Cie Naturelle 1,5L')}&tag=test-21`,
    );
  });

  it('marktplatz-mapping: DE, FR, IT, ES auf die jeweilige TLD', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_DE = 'tag-de';
    process.env.NEXT_PUBLIC_AMZ_TAG_FR = 'tag-fr';
    process.env.NEXT_PUBLIC_AMZ_TAG_IT = 'tag-it';
    process.env.NEXT_PUBLIC_AMZ_TAG_ES = 'tag-es';

    expect(affiliateSearchUrl({ brand: 'X', country: 'DE' })).toContain('amazon.de/');
    expect(affiliateSearchUrl({ brand: 'X', country: 'FR' })).toContain('amazon.fr/');
    expect(affiliateSearchUrl({ brand: 'X', country: 'IT' })).toContain('amazon.it/');
    expect(affiliateSearchUrl({ brand: 'X', country: 'ES' })).toContain('amazon.es/');
  });

  it('AT nutzt amazon.de mit dem DE-Tag (kein eigener AT-Tag)', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_DE = 'tag-de';
    const url = affiliateSearchUrl({ brand: 'Radenska', country: 'AT' });
    expect(url).toBe('https://www.amazon.de/s?k=Radenska&tag=tag-de');
  });

  it('AT liefert null, wenn auch kein DE-Tag gesetzt ist', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_FR = 'tag-fr';
    const url = affiliateSearchUrl({ brand: 'Radenska', country: 'AT' });
    expect(url).toBeNull();
  });
});

describe('marketplaceForContext', () => {
  it('bevorzugt ein explizites Land vor der Locale', () => {
    expect(marketplaceForContext({ country: 'FR', locale: 'de' })).toBe('FR');
  });

  it('faellt bei fehlendem oder unbekanntem Land auf die Locale-Ableitung zurueck', () => {
    expect(marketplaceForContext({ locale: 'fr' })).toBe('FR');
    expect(marketplaceForContext({ country: 'US', locale: 'it' })).toBe('IT');
  });

  it('leitet DE, FR, IT, ES 1:1 aus der Locale ab, EN faellt auf DE', () => {
    expect(marketplaceForContext({ locale: 'de' })).toBe('DE');
    expect(marketplaceForContext({ locale: 'fr' })).toBe('FR');
    expect(marketplaceForContext({ locale: 'it' })).toBe('IT');
    expect(marketplaceForContext({ locale: 'es' })).toBe('ES');
    expect(marketplaceForContext({ locale: 'en' })).toBe('DE');
  });
});

describe('equipmentSearchUrl', () => {
  it('liefert null ohne gesetzten Tag', () => {
    expect(equipmentSearchUrl({ searchTerm: 'Kaffeewaage', locale: 'de' })).toBeNull();
  });

  it('baut die URL ueber die Locale-Ableitung', () => {
    process.env.NEXT_PUBLIC_AMZ_TAG_IT = 'tag-it';
    const url = equipmentSearchUrl({ searchTerm: 'Bilancia caffè', locale: 'it' });
    expect(url).toBe(`https://www.amazon.it/s?k=${encodeURIComponent('Bilancia caffè')}&tag=tag-it`);
  });
});
