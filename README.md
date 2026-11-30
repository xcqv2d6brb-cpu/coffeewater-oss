# Coffeewater

Coffeewater hilft beim Kaffee-Brühen die richtige Wasserwahl zu treffen: Anhand von Gesamthärte
und Alkalität empfiehlt das Tool die passenden Mineralwässer für Filter, Espresso, AeroPress oder
Cold Brew -- alternativ per Etikett-Scan für ein beliebiges Wasser. Live unter
[getcoffeewater.com](https://getcoffeewater.com).

## Daten

Dieses Repo enthält einen **Beispieldatensatz** (`data/waters.json`, 95 Wässer aus DE, AT, FR, IT
und ES). Jeder Eintrag nennt im Feld `source` seine Quelle, überwiegend die Analysewerte auf den
Herstellerseiten. Der vollständige Katalog der Live-Seite ist nicht Teil des Repos, weil er
Werte aus Drittquellen enthält, deren Weitergabe nicht geklärt ist. `data/delisted.json` ist hier
leer.

Ein paar Tests prüfen konkrete Wässer und Mengen des vollen Katalogs. Sie werden mit dem
Beispieldatensatz automatisch übersprungen (`FULL_CATALOG` in `tests/`).

Neue Wässer gern per Pull Request, bitte immer mit `source` auf eine öffentliche Analyse des
Herstellers oder vom Etikett.

## Lizenz

Code unter [MIT](./LICENSE).

## Stack

- [Next.js 16](https://nextjs.org) (App Router, statisch generiert)
- [next-intl](https://next-intl.dev) für i18n (5 Locales: de, en, fr, it, es -- lokalisierte Pfade)
- [AI SDK](https://sdk.vercel.ai) + Vercel AI Gateway für den Etikett-Scan (Google Gemini 2.5 Flash)
- [Vercel Analytics](https://vercel.com/docs/analytics) für cookielose Reichweitenmessung
- TypeScript, Tailwind CSS v4, Vitest

## Lokale Entwicklung

```bash
pnpm install     # Dependencies installieren
pnpm dev         # Dev-Server (Turbopack), http://localhost:3000
pnpm test        # Vitest-Suite einmalig
pnpm test:watch  # Vitest im Watch-Modus
pnpm build       # Produktions-Build (1.9k+ statische Seiten)
pnpm lint        # ESLint
```

## Umgebungsvariablen

| Variable | Zweck | Pflicht |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Basis-URL für Sitemap, robots.txt, OG-/Canonical-Metadaten | empfohlen (Fallback `http://localhost:3000`) |
| `NEXT_PUBLIC_AMZ_TAG_DE` | Amazon-Partner-Tag für den deutschen Marktplatz (`amazon.de`, gilt auch für AT) | optional |
| `NEXT_PUBLIC_AMZ_TAG_FR` | Amazon-Partner-Tag für `amazon.fr` | optional |
| `NEXT_PUBLIC_AMZ_TAG_IT` | Amazon-Partner-Tag für `amazon.it` | optional |
| `NEXT_PUBLIC_AMZ_TAG_ES` | Amazon-Partner-Tag für `amazon.es` | optional |
| `VERCEL_OIDC_TOKEN` | Auth für den Vercel AI Gateway (Etikett-Scan-Route `/api/scan`) | ja, für den Scan |
| `SCAN_MODEL` | Übersteuert das Scan-Modell (Default `google/gemini-2.5-flash`), z.B. `anthropic/claude-haiku-4.5` nach Gateway-Credit-Kauf | optional |

Ohne gesetzten Amazon-Tag rendert die Seite keine Partnerlinks (nicht-kommerziell, siehe
`lib/affiliate.ts`). `VERCEL_OIDC_TOKEN` wird von Vercel automatisch bereitgestellt, lokal per
`vercel env pull` oder `vercel link`.

## Vor dem Launch

Betreiber-Name, -Adresse und -Kontakt-E-Mail für Impressum und Datenschutzerklärung sind in
[`lib/site-config.ts`](./lib/site-config.ts) als Platzhalter hinterlegt -- vor dem Launch dort
ausfüllen.
