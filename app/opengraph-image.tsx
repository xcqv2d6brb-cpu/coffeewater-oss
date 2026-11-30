import { ImageResponse } from 'next/og';

// Ein einziges, locale-unabhaengiges OG-Bild auf Root-Ebene fuer alle Routen
// (Home, alle 1.945 Wasser- und 20 Methoden-Seiten) -- keine 1.945 Einzelbilder.
export const alt = 'Coffeewater — welches wasser. macht den kaffee.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const INK = '#1F1D1A';
const PAPER = '#ECEAE4';
const FLARE = '#FF3B14';
const FLARE_SOFT = '#FFE5DD';
const LINE = '#B5AEA2';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '76px 92px',
          background: PAPER,
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 16,
              letterSpacing: 5,
              color: INK,
              textTransform: 'uppercase',
              fontWeight: 600,
            }}
          >
            <span style={{ display: 'flex', width: 8, height: 8, borderRadius: 999, background: FLARE }} />
            lab record
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 116,
              fontWeight: 600,
              letterSpacing: 4,
              color: INK,
              lineHeight: 1,
            }}
          >
            COFFEEWATER
          </div>
          <div style={{ display: 'flex', fontSize: 30, color: INK, opacity: 0.72 }}>
            welches wasser. macht den kaffee.
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 17,
              color: INK,
              opacity: 0.62,
              letterSpacing: 1,
            }}
          >
            <span>th · gesamthärte</span>
            <span>110 ppm</span>
          </div>
          <div style={{ display: 'flex', position: 'relative', width: '100%', height: 16 }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, top: 7, height: 2, background: LINE }} />
            <div
              style={{
                display: 'flex',
                position: 'absolute',
                left: '26%',
                width: '24%',
                top: 3,
                height: 10,
                background: FLARE_SOFT,
              }}
            />
            <div style={{ display: 'flex', position: 'absolute', left: '38%', top: -4, width: 4, height: 22, background: FLARE }} />
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
