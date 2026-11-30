import { NextRequest, NextResponse } from 'next/server';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import {
  MAX_IMAGE_BYTES,
  isAllowedImageType,
  checkRateLimit,
  getClientIp,
  isModelRestrictedError,
} from '@/lib/scan-guard';

// Gateway sperrt Anthropic-Modelle im Free Tier (Stand 2026-07, 403
// RestrictedModelsError) -- Gemini 2.5 Flash ist frei nutzbar und liest das
// Etikett zuverlaessig. Per Env-Var uebersteuerbar, z.B. nach Credit-Kauf.
const SCAN_MODEL = process.env.SCAN_MODEL ?? 'google/gemini-2.5-flash';

const Schema = z.object({
  brand: z.string().nullable(),
  product: z.string().nullable(),
  ca: z.number().describe('Calcium in mg/L'),
  mg: z.number().describe('Magnesium in mg/L'),
  hco3: z.number().describe('Bicarbonate (HCO3-) in mg/L'),
  na: z.number().describe('Sodium in mg/L'),
  so4: z.number().nullable(),
  cl: z.number().nullable(),
  carbonation: z.enum(['still', 'medium', 'sparkling']),
  confidence: z.number().min(0).max(1),
});

const SYSTEM_PROMPT =
  'Extract mineral content from this water bottle label. ' +
  'Return values in mg/L. If "Bikarbonat", "Hydrogencarbonat", "HCO3", or "bicarbonati" is given, that is hco3. ' +
  'Detect carbonation: still=naturale/non gassata/ohne Kohlensaeure/sin gas/plate, ' +
  'sparkling=frizzante/con gas/Sprudel/petillante, medium=leggermente/medium/leicht. ' +
  'Set confidence 0-1 based on label legibility. If a value is missing or unreadable, estimate 0 and reduce confidence accordingly.';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'too many scans, try again later', code: 'rate_limited' }, { status: 429 });
  }

  // Fruehe, guenstige Vorpruefung anhand des deklarierten Content-Length --
  // spart das vollstaendige Einlesen offensichtlich zu grosser Uploads.
  const declaredLength = Number(req.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: 'image too large', code: 'payload_too_large' }, { status: 413 });
  }

  // req.formData() wirft bei fehlendem/falschem Content-Type (kein
  // multipart/form-data) -- ohne Fang wuerde das unbehandelt bis zu einem
  // 500 durchschlagen statt einer sauberen 400-Antwort.
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'invalid form data', code: 'invalid_form_data' }, { status: 400 });
  }

  const file = formData.get('image');
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'no image', code: 'no_image' }, { status: 400 });
  }

  // Verlaesslicher Check auf der tatsaechlichen Dateigroesse (Content-Length
  // kann fehlen oder falsch sein).
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: 'image too large', code: 'payload_too_large' }, { status: 413 });
  }

  if (!isAllowedImageType(file.type)) {
    return NextResponse.json({ error: 'unsupported image type', code: 'unsupported_media_type' }, { status: 415 });
  }

  const buf = Buffer.from(await file.arrayBuffer());

  try {
    const { experimental_output: object } = await generateText({
      model: SCAN_MODEL,
      experimental_output: Output.object({ schema: Schema }),
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: SYSTEM_PROMPT },
            { type: 'image', image: buf, mediaType: file.type || 'image/jpeg' },
          ],
        },
      ],
    });
    return NextResponse.json(object);
  } catch (err) {
    console.error('scan error', err);
    if (isModelRestrictedError(err)) {
      return NextResponse.json(
        { error: 'scan temporarily unavailable', code: 'scan_unavailable' },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: 'scan failed', code: 'scan_failed' }, { status: 500 });
  }
}
