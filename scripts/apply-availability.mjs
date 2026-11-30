// Wendet Klassifikations-Patches auf data/waters.json an.
// Aufruf: node scripts/apply-availability.mjs <patches.json>
// Patch-Format: [{ id, availability, regions?, retailers? }]
// Schreibt nur, wenn ALLE Patches valide sind (alles-oder-nichts).
import { readFileSync, writeFileSync } from 'node:fs';

const watersPath = new URL('../data/waters.json', import.meta.url);
const patchPath = process.argv[2];
if (!patchPath) {
  console.error('Usage: node scripts/apply-availability.mjs <patches.json>');
  process.exit(1);
}

const VALID_REGIONS = new Set([
  'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
  'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH',
]);

const waters = JSON.parse(readFileSync(watersPath, 'utf8'));
const patches = JSON.parse(readFileSync(patchPath, 'utf8'));
const byId = new Map(waters.map((w) => [w.id, w]));

let errors = 0;
for (const p of patches) {
  const w = byId.get(p.id);
  if (!w) {
    console.error(`unbekannte id: ${p.id}`);
    errors++;
    continue;
  }
  if (!['national', 'regional'].includes(p.availability)) {
    console.error(`${p.id}: availability ungueltig: ${p.availability}`);
    errors++;
    continue;
  }
  if (p.availability === 'regional') {
    const ok = Array.isArray(p.regions) && p.regions.length > 0 && p.regions.every((r) => VALID_REGIONS.has(r));
    if (!ok) {
      console.error(`${p.id}: regions ungueltig: ${JSON.stringify(p.regions)}`);
      errors++;
      continue;
    }
    w.regions = [...new Set(p.regions)];
  } else {
    delete w.regions;
  }
  w.availability = p.availability;
  if (Array.isArray(p.retailers) && p.retailers.length > 0) {
    w.retailers = p.retailers.map((r) => r.toLowerCase());
  }
}

if (errors > 0) {
  console.error(`${errors} fehlerhafte Patches -- nichts geschrieben.`);
  process.exit(1);
}

writeFileSync(watersPath, JSON.stringify(waters, null, 2) + '\n');
console.log(`${patches.length} Patches angewendet.`);
