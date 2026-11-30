import type { Water } from './scoring';
import { isDeRegion } from './regions';
import data from '@/data/waters.json';

const WATERS = data as Water[];

export function allWaters(): Water[] {
  return WATERS;
}

// Pure Filterfunktion, damit die Region-Logik mit Fixtures testbar ist,
// ohne am eingebundenen Katalog zu haengen.
export function filterWaters(
  waters: Water[],
  country: string,
  retailers?: string[],
  region?: string,
): Water[] {
  return waters.filter((w) => {
    if (!w.countries.includes(country)) return false;
    if (retailers && retailers.length > 0) {
      // Case-insensitiv vergleichen: die Retailer-Tokens aus CountryStep sind
      // lowercase, Wasser-Daten koennen aber kapitalisiert gepflegt werden.
      const wanted = retailers.map((r) => r.toLowerCase());
      if (!w.retailers || !w.retailers.some((r) => wanted.includes(r.toLowerCase()))) return false;
    }
    // Regionen-Layer: harter Filter, nur fuer DE. Waesser ohne availability
    // gelten als national (Uebergangsregel bis zur vollstaendigen Klassifikation).
    if (region && country === 'DE' && isDeRegion(region)) {
      if (w.availability === 'regional' && !(w.regions ?? []).includes(region)) return false;
    }
    return true;
  });
}

export function watersForCountry(country: string, retailers?: string[], region?: string): Water[] {
  return filterWaters(WATERS, country, retailers, region);
}

export function findWater(id: string): Water | undefined {
  return WATERS.find((w) => w.id === id);
}

export function formatCalibrationDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${mm}/${d.getUTCFullYear()}`;
}
