// Ziel-Mineralprofile pro Bruehmethode.
// Werte als ppm CaCO3 (Total Hardness und Alkalinitaet),
// Sodium als mg/L. Quellen: SCA 310-2021, Hendon/Colonna-Dashwood,
// Wellinger (SCA Magazine #9), kaffeemacher.de.

export type Range = { min: number; ideal: number; max: number };

export type BrewProfile = {
  id: 'filter' | 'espresso' | 'aeropress_moka' | 'cold_brew';
  label: { de: string; en: string; it: string; es: string; fr: string };
  totalHardness: Range;
  alkalinity: Range;
  preferMagnesium: boolean;
  maxSodium: number;
  sources: string[];
};

export const PROFILES: BrewProfile[] = [
  {
    id: 'filter',
    label: { de: 'Filter / Pour-Over', en: 'Filter / Pour-Over', it: 'Filtro', es: 'Filtro', fr: 'Filtre' },
    totalHardness: { min: 50, ideal: 110, max: 175 },
    alkalinity: { min: 40, ideal: 50, max: 75 },
    preferMagnesium: true,
    maxSodium: 20,
    sources: ['SCA 310-2021', 'kaffeemacher.de Filter 2-3 dH'],
  },
  {
    id: 'espresso',
    label: { de: 'Espresso', en: 'Espresso', it: 'Espresso', es: 'Espresso', fr: 'Espresso' },
    totalHardness: { min: 35, ideal: 75, max: 120 },
    alkalinity: { min: 50, ideal: 80, max: 130 },
    preferMagnesium: false,
    maxSodium: 25,
    sources: ['SCA Magazine #9 (Wellinger)', 'kaffeemacher.de Espresso 3-6 dH'],
  },
  {
    id: 'aeropress_moka',
    label: { de: 'AeroPress / Moka', en: 'AeroPress / Moka', it: 'AeroPress / Moka', es: 'AeroPress / Moka', fr: 'AeroPress / Moka' },
    totalHardness: { min: 50, ideal: 90, max: 150 },
    alkalinity: { min: 40, ideal: 60, max: 100 },
    preferMagnesium: true,
    maxSodium: 25,
    sources: ['Mittelweg Filter/Espresso, kein offizieller Standard'],
  },
  {
    id: 'cold_brew',
    label: { de: 'Cold Brew', en: 'Cold Brew', it: 'Cold Brew', es: 'Cold Brew', fr: 'Cold Brew' },
    totalHardness: { min: 50, ideal: 130, max: 200 },
    alkalinity: { min: 30, ideal: 50, max: 80 },
    preferMagnesium: true,
    maxSodium: 30,
    sources: ['SCA Standard adaptiert'],
  },
];
