export interface SwatchProps {
  /** The colour as it is written in CSS, in light and in dark. */
  light: string;
  dark: string;
  /** What each lies on. A colour that lets something through is seen as it is used. */
  on: { light: string; dark: string };
  label: string;
}

/** A colour in light and in dark, side by side, each on the ground of its mode. */
export function Swatch({ light, dark, on, label }: SwatchProps) {
  return (
    <svg className="ledger-swatch" viewBox="0 0 48 24" role="img" aria-label={label}>
      <rect width="24" height="24" fill={on.light} />
      <rect width="24" height="24" fill={light} />
      <rect x="24" width="24" height="24" fill={on.dark} />
      <rect x="24" width="24" height="24" fill={dark} />
    </svg>
  );
}
