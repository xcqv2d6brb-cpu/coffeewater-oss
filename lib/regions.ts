// Bundesland-Codes (ISO 3166-2:DE ohne Prefix) fuer den Regionen-Layer.
// Labels sind deutsche Eigennamen und werden bewusst nicht uebersetzt --
// die Regionsauswahl erscheint nur bei Land DE.
export const DE_REGION_CODES = [
  'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
  'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH',
] as const;

export type DeRegionCode = (typeof DE_REGION_CODES)[number];

export const DE_REGION_LABELS: Record<DeRegionCode, string> = {
  BW: 'Baden-Württemberg',
  BY: 'Bayern',
  BE: 'Berlin',
  BB: 'Brandenburg',
  HB: 'Bremen',
  HH: 'Hamburg',
  HE: 'Hessen',
  MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen',
  NW: 'Nordrhein-Westfalen',
  RP: 'Rheinland-Pfalz',
  SL: 'Saarland',
  SN: 'Sachsen',
  ST: 'Sachsen-Anhalt',
  SH: 'Schleswig-Holstein',
  TH: 'Thüringen',
};

export function isDeRegion(code: string): code is DeRegionCode {
  return (DE_REGION_CODES as readonly string[]).includes(code);
}
