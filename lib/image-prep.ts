// Bildvorbereitung fuer den Etikett-Scan: Handyfotos sind oft groesser als
// das 4-MB-Limit von /api/scan, und iPhone-HEIC kann das AI-Modell nicht
// verarbeiten. Verkleinern + Neukodieren als JPEG im Browser loest beides.
// Reine Rechenlogik (targetDimensions) ist getrennt, damit sie ohne
// Browser-APIs testbar bleibt.

export const SCAN_MAX_DIMENSION = 1600;
export const SCAN_JPEG_QUALITY = 0.82;

export function targetDimensions(
  width: number,
  height: number,
  maxDim: number = SCAN_MAX_DIMENSION,
): { width: number; height: number } {
  if (width <= maxDim && height <= maxDim) return { width, height };
  const scale = maxDim / Math.max(width, height);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export async function prepareImageForScan(file: File): Promise<Blob> {
  try {
    // from-image bäckt die EXIF-Orientierung ein, sonst kommen gedrehte
    // Hochformat-Fotos beim Modell seitenverkehrt an.
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const { width, height } = targetDimensions(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      // Bitmap freigeben, bevor wir vorzeitig zurueckkehren -- sonst haelt
      // der Browser die dekodierten Pixel unnoetig im Speicher.
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', SCAN_JPEG_QUALITY),
    );
    return blob ?? file;
  } catch {
    // Format, das der Browser nicht dekodieren kann: Original schicken,
    // der Server antwortet dann mit einem klaren Fehlercode.
    return file;
  }
}
