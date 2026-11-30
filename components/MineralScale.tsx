// Wiederverwendbare Messwert-Skala: horizontale Zielzonen-Skala mit Marker.
// Reine Praesentationskomponente ohne next-intl-Abhaengigkeit, damit sie
// unveraendert auf spaeteren SEO-Detailseiten wiederverwendet werden kann --
// alle sichtbaren Texte (Name, Zonen-Beschriftung) werden vom Aufrufer
// bereits uebersetzt hereingereicht.

export type MineralScaleZone = {
  min: number;
  max: number;
  ideal?: number;
};

export type MineralScaleProps = {
  /** Kurzform, z.B. "th", "alk" -- wissenschaftliche Abkuerzung, unuebersetzt. */
  abbr: string;
  /** Ausgeschriebener, uebersetzter Name, z.B. "gesamthaerte". */
  name: string;
  /** Ist-Wert. */
  value: number;
  /** Einheit, z.B. "ppm". */
  unit: string;
  /** Skalen-Untergrenze (Achse, nicht Zielzone). */
  min: number;
  /** Skalen-Obergrenze (Achse, nicht Zielzone). */
  max: number;
  /** Optionale Zielzone (schraffiertes Band). */
  zone?: MineralScaleZone;
  /** Vom Aufrufer bereits uebersetzte Zonen-Beschriftung, z.B. "zielzone 90-150 ppm". */
  zoneLabel?: string;
  /** Nachkommastellen fuer die Anzeige (Standard 0). */
  precision?: number;
};

const TICK_COUNT = 11;

export default function MineralScale({
  abbr,
  name,
  value,
  unit,
  min,
  max,
  zone,
  zoneLabel,
  precision = 0,
}: MineralScaleProps) {
  const span = max - min || 1;
  const pct = (n: number) => Math.min(100, Math.max(0, ((n - min) / span) * 100));

  const markerPct = pct(value);
  const zoneLeft = zone ? pct(zone.min) : undefined;
  const zoneWidth = zone ? Math.max(0, pct(zone.max) - pct(zone.min)) : undefined;
  const idealPct = zone?.ideal !== undefined ? pct(zone.ideal) : undefined;

  return (
    <div className="kw-scale">
      <div className="kw-scale__top">
        <p className="kw-scale__name">
          <b>{abbr}</b>
          <span>{name}</span>
          {zoneLabel && <em>{zoneLabel}</em>}
        </p>
        <p className="kw-scale__reading">
          {value.toFixed(precision)} <small>{unit}</small>
        </p>
      </div>
      <div className="kw-scale__rail">
        {zone && zoneLeft !== undefined && zoneWidth !== undefined && (
          <span className="kw-scale__zone" style={{ left: `${zoneLeft}%`, width: `${zoneWidth}%` }} />
        )}
        <span className="kw-scale__line" />
        <span className="kw-scale__ticks">
          {Array.from({ length: TICK_COUNT }).map((_, i) => (
            <i key={i} />
          ))}
        </span>
        {idealPct !== undefined && <span className="kw-scale__ideal" style={{ left: `${idealPct}%` }} />}
        <span className="kw-scale__marker" style={{ left: `${markerPct}%` }} />
      </div>
      <div className="kw-scale__axis">
        <span>{min}</span>
        <span>
          {max} {unit}
        </span>
      </div>
    </div>
  );
}
