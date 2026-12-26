interface Measured {
  readonly passed: number;
  readonly total: number;
  /** The day on which the suite ran. */
  readonly on: string;
  /** A file of the style has changed since then. */
  readonly isOld: boolean;
}

/** What the conformance suite said about each style when it last ran, see scripts/measure.ts. */
export const measured: Readonly<Record<string, Measured>> = Object.assign(
  {},
  ...Object.values(
    import.meta.glob("./measured.generated.json", { eager: true, import: "default" }),
  ),
);
