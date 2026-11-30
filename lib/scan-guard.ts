// Haertung fuer /api/scan: Groessen-/Typ-Grenzen und ein Best-effort-
// Rate-Limit. Als eigenes Modul ausgelagert, damit die Logik ohne Netzwerk
// und ohne den 'ai'-SDK-Import der Route testbar ist.

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

// image/heic und image/gif fehlen bewusst: Die App-Allowlist erlaubt nur
// JPEG/PNG/WebP -- die Formate, die als fotografierte Etiketten sinnvoll
// sind. Der Client rekodiert ohnehin zu JPEG (lib/image-prep.ts); kommt doch
// ein anderes Format an, ist eine klare 415 besser als ein spaeter 500 beim
// Modellaufruf.
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function isAllowedImageType(type: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(type);
}

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 Stunde
export const RATE_LIMIT_MAX = 10; // Scans pro IP und Fenster

// Modul-Scope Map: ip -> Zeitstempel (ms) der Anfragen im aktuellen Fenster.
// Bewusst ohne externe Infrastruktur (Redis o.ae.) -- das ist Best-effort
// PRO INSTANZ. Auf Fluid Compute koennen mehrere Instanzen parallel laufen
// und jede hat ihre eigene Map, das reale Limit kann also hoeher liegen als
// RATE_LIMIT_MAX. Fuer den Zweck hier (grobe Missbrauchsbremse gegen die
// kostenpflichtige AI-Anfrage) reicht das; ein globales Limit braeuchte
// einen externen Store.
const hits = new Map<string, number[]>();

export function checkRateLimit(ip: string, now: number = Date.now()): { allowed: boolean; remaining: number } {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX) {
    hits.set(ip, recent);
    return { allowed: false, remaining: 0 };
  }

  recent.push(now);
  hits.set(ip, recent);
  return { allowed: true, remaining: RATE_LIMIT_MAX - recent.length };
}

// Erste Adresse aus x-forwarded-for (Vercel-Edge setzt den echten Client
// zuerst). Ohne Header (z.B. lokal) faellt alles auf einen gemeinsamen
// Schluessel zurueck -- fuer ein Best-effort-Limit akzeptabel.
export function getClientIp(req: { headers: Headers }): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip') ?? 'unknown';
}

// Das AI Gateway meldet gesperrte Modelle (z.B. Anthropic im Free Tier) als
// Fehler mit statusCode 403. Das ist ein Konfigurations-/Kontoproblem, kein
// Nutzerfehler -- die Route soll dann 503 mit eigenem Code antworten statt
// eines generischen 500.
export function isModelRestrictedError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const status = (err as { statusCode?: unknown }).statusCode;
  return status === 403;
}
