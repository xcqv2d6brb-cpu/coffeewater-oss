'use client';
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { track } from '@vercel/analytics';
import type { ScoreReason } from '@/lib/scoring';
import { prepareImageForScan } from '@/lib/image-prep';

type Props = {
  brewMethod: string;
  onResult: (r: { water: unknown; score: { total: number; reasons: ScoreReason[] } }) => void;
};

// Fehlercodes, die /api/scan (siehe app/api/scan/route.ts) als "code" liefert
// und fuer die es eine eigene i18n-Meldung gibt. Unbekannte/fehlende Codes
// fallen auf die generische Meldung zurueck.
const KNOWN_ERROR_CODES = new Set([
  'rate_limited',
  'payload_too_large',
  'unsupported_media_type',
  'scan_failed',
  'scan_unavailable',
]);

function errorKey(code: unknown): string {
  return typeof code === 'string' && KNOWN_ERROR_CODES.has(code)
    ? `scan.error.${code}`
    : 'scan.error.generic';
}

export default function PhotoUploadDialog({ brewMethod, onResult }: Props) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dialog kontrolliert steuern: so koennen wir nach erfolgreichem Scan
  // programmatisch schliessen. Fehlertext beim Oeffnen/Schliessen zuruecksetzen,
  // damit beim naechsten Versuch keine alte Fehlermeldung aufblitzt.
  function handleOpenChange(next: boolean) {
    setOpen(next);
    setError(null);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const image = await prepareImageForScan(file);
      const fd = new FormData();
      fd.append('image', image, 'label.jpg');
      let scanRes: Response;
      try {
        scanRes = await fetch('/api/scan', { method: 'POST', body: fd });
      } catch {
        setError(t('scan.error.network'));
        return;
      }
      const scan = await scanRes.json().catch(() => null);
      if (!scanRes.ok) {
        setError(t(errorKey(scan?.code)));
        return;
      }
      const recoRes = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          brewMethod,
          single: {
            ...scan,
            id: 'scanned',
            countries: [],
            source: 'scanned',
            verifiedAt: new Date().toISOString(),
          },
        }),
      });
      if (!recoRes.ok) {
        setError(t('scan.error.generic'));
        return;
      }
      const reco = await recoRes.json();
      onResult(reco.single);
      track('scan_result', { method: brewMethod });
      // Erfolgreicher Scan: Dialog schliessen, Ergebnis steht schon im Parent-State.
      setOpen(false);
    } catch {
      setError(t('scan.error.generic'));
    } finally {
      setBusy(false);
      // Input zuruecksetzen: sonst feuert onChange beim erneuten Auswaehlen
      // derselben Datei (z.B. "Versuch es noch einmal" am Desktop) nicht,
      // weil sich der value-String des Inputs nicht aendert.
      e.target.value = '';
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <button
            type="button"
            className="kw-btn kw-btn--ghost"
            style={{ width: '100%' }}
          />
        }
      >
        {t('scan.cta')}
      </DialogTrigger>
      <DialogContent style={{ background: 'var(--kw-paper)', border: '1px solid var(--kw-line)' }}>
        <DialogTitle>
          <span className="kw-h3" style={{ display: 'block' }}>
            {t('scan.cta')}
          </span>
        </DialogTitle>
        <DialogDescription>
          <span className="kw-body-s" style={{ color: 'var(--kw-ink-2)' }}>
            {t('subtitle')}
          </span>
        </DialogDescription>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onFile}
          disabled={busy}
          className="kw-input"
        />
        {busy && (
          <div role="status" aria-live="polite">
            <p className="kw-mono" style={{ color: 'var(--kw-ink-2)' }}>
              {t('scan.uploading')}
            </p>
            {/* Rein dekorativ: wandernde Scan-Linie als Warte-Feedback */}
            <div className="kw-scan-busy" aria-hidden="true">
              <span className="kw-scan-busy__beam" />
            </div>
          </div>
        )}
        {error && (
          <p className="kw-mono" style={{ color: 'var(--kw-flare)' }}>
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
