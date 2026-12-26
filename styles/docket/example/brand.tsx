import { brand } from "@openlinkos/livery-example";

/** The mark of the station in the ink of the column. */
export function StationMark() {
  return (
    <svg viewBox={brand.viewBox} width={32} height={32} aria-hidden="true">
      <path d={brand.sun} fill="currentColor" />
      {brand.lines.map((line) => (
        <path key={line} d={line} stroke="currentColor" strokeWidth={2} />
      ))}
    </svg>
  );
}

/** The same sun over the same ice, as large as a plane. */
export function Horizon() {
  return (
    <svg
      className="station-horizon"
      viewBox="0 0 1440 720"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <circle cx={1040} cy={392} r={270} />
      <path d="M0 392H1440V720H0Z" />
      <path d="M0 528H1440V720H0Z" />
    </svg>
  );
}
