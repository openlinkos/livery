import { brand } from "@openlinkos/livery-example";

export function StationMark() {
  return (
    <svg
      viewBox={brand.viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={brand.sun} fill="var(--warning-mark)" stroke="none" />
      {brand.lines.map((line) => (
        <path key={line} d={line} />
      ))}
    </svg>
  );
}
