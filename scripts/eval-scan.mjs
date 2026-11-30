// Misst die Erkennungsrate von /api/scan gegen Fixture-Bilder.
// Aufruf: node scripts/eval-scan.mjs [baseUrl]   (Default http://localhost:3000)
// Achtung: jeder Lauf kostet AI-Gateway-Guthaben, deshalb kein Teil von pnpm test.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:3000';
const dir = 'tests/fixtures/labels';
const expected = JSON.parse(await readFile(path.join(dir, 'expected.json'), 'utf8'));

const files = (await readdir(dir)).filter((f) => /\.(jpe?g|png)$/i.test(f));
if (files.length === 0) {
  console.log('Keine Bilder in', dir, '- PNG/JPG ablegen (siehe README).');
  process.exit(0);
}

// Kurze, lesbare Fehlermeldung statt rohem Stacktrace, falls der Dev-Server
// nicht laeuft (fetch wirft dann ein TypeError mit ECONNREFUSED als cause).
function describeFetchError(err) {
  const code = err?.cause?.code;
  const msg = err instanceof Error ? err.message : String(err);
  return code ? `${msg} (${code})` : msg;
}

const tolerance = (want) => Math.max(Math.abs(want) * 0.1, 5);
let pass = 0;
for (const f of files) {
  const key = f.replace(/\.[^.]+$/, '');
  const want = expected[key];
  if (!want) {
    console.log(`SKIP ${f} (kein Eintrag in expected.json)`);
    continue;
  }
  const buf = await readFile(path.join(dir, f));
  const fd = new FormData();
  const type = /\.png$/i.test(f) ? 'image/png' : 'image/jpeg';
  fd.append('image', new Blob([buf], { type }), f);

  let res;
  try {
    res = await fetch(`${base}/api/scan`, { method: 'POST', body: fd });
  } catch (err) {
    console.log(`FAIL ${f}: ${describeFetchError(err)} - laeuft der Server unter ${base}?`);
    continue;
  }
  if (!res.ok) {
    console.log(`FAIL ${f}: HTTP ${res.status}`);
    continue;
  }
  const got = await res.json();
  const fields = ['ca', 'mg', 'hco3', 'na'];
  const diffs = fields
    .filter((k) => want[k] != null)
    .map((k) => ({ k, want: want[k], got: got[k], ok: Math.abs((got[k] ?? NaN) - want[k]) <= tolerance(want[k]) }));
  const carbOk = !want.carbonation || want.carbonation === got.carbonation;
  const ok = diffs.every((d) => d.ok) && carbOk;
  if (ok) pass += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${f} confidence=${got.confidence}`);
  for (const d of diffs) {
    if (!d.ok) console.log(`   ${d.k}: erwartet ${d.want}, bekommen ${d.got}`);
  }
  if (!carbOk) console.log(`   carbonation: erwartet ${want.carbonation}, bekommen ${got.carbonation}`);
}

// Nenner konsistent zur Zaehlung oben: nur Dateien mit Eintrag in
// expected.json zaehlen als bewertet (SKIP-Dateien verzerren sonst sowohl
// die gedruckte Quote als auch die Exit-Code-Entscheidung).
const evaluated = files.filter((f) => expected[f.replace(/\.[^.]+$/, '')]).length;
if (evaluated === 0) {
  console.log('Keine der Bild-Dateien hat einen Eintrag in expected.json - siehe README.');
  process.exit(0);
}
const rate = pass / evaluated;
console.log(`\nErkennungsrate: ${pass} von ${evaluated} (${Math.round(rate * 100)}%)`);
process.exit(rate >= 0.8 ? 0 : 1);
