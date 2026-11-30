// Wasserchemie-Konvertierungen.
// Faktoren laut SCA-Standard / EU-Wasserchemie:
// 1 mg/L Ca = 2.5 mg/L CaCO3
// 1 mg/L Mg = 4.1 mg/L CaCO3
// 1 mg/L HCO3 = 0.82 mg/L CaCO3 (Alkalinitaet) -> Bicarbonat / 1.22
// 1 °dH = 17.85 ppm CaCO3
// Ca / 7.14 = °dH ; Mg / 4.35 = °dH ; HCO3 / 21.8 = °dH KH

export function totalHardness(caMgL: number, mgMgL: number): number {
  return 2.5 * caMgL + 4.1 * mgMgL;
}

export function alkalinity(hco3MgL: number): number {
  return hco3MgL / 1.22;
}

export function mgLToDH(mgL: number, ion: 'ca' | 'mg' | 'hco3'): number {
  const f = { ca: 7.14, mg: 4.35, hco3: 21.8 }[ion];
  return mgL / f;
}

export function ppmCaCO3ToDH(ppm: number): number {
  return ppm / 17.85;
}
