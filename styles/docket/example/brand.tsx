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
    <svg className="station-horizon" aria-hidden="true">
      <circle />
      <rect width="100%" height="100%" />
      <rect width="100%" height="100%" />
    </svg>
  );
}
