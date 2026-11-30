# Fixtures fuer den Scan-Eval

Dieser Ordner ist der Input fuer `scripts/eval-scan.mjs`, das Mess-Werkzeug fuer die
Erkennungsrate von `/api/scan`.

## Bilder ablegen

PNG- oder JPG-Dateien hier ablegen. Der Dateiname (ohne Endung) ist der Key in
`expected.json`, z. B. `label-01.jpg` -> Eintrag `label-01`. Ohne passenden Eintrag
wird die Datei beim Eval uebersprungen (SKIP).

Echte Supermarkt-Fotos sind Gold: Sie zeigen, wie das Vision-Modell mit
Reflexionen, Schraeglage und echtem Etikettendesign umgeht. Bitte reale Fotos
bevorzugt hier ablegen und in `expected.json` ergaenzen.

`label-01.html` und `label-02.html` sind synthetische Etiketten als Fallback,
falls (noch) keine echten Fotos vorhanden sind. Sie werden vom Orchestrator im
Browser gerendert und als PNG hier abgelegt (z. B. `label-01.png`) -- die
HTML-Dateien selbst werden vom Eval-Skript nicht gelesen.

## Toleranz

Ein Wert gilt als Treffer, wenn die Abweichung zum erwarteten Wert innerhalb von
±10 Prozent ODER ±5 mg/L liegt (je nachdem, was groesser ist). Bei `carbonation`
muss der Wert exakt uebereinstimmen.

## Hinweis zu Kosten

Jeder Lauf von `eval-scan.mjs` ruft `/api/scan` fuer jedes Bild auf und kostet
dadurch AI-Gateway-Guthaben (Bruchteile eines Cents pro Bild). Deshalb ist das
Skript bewusst kein Teil von `pnpm test`.
