/** What a script may count on. */
export const exitCode = {
  /** It did what it was asked for, and there is nothing to look at. */
  ok: 0,
  /** It did what it was asked for, and found something that somebody has to look at. */
  found: 1,
  /** It was called wrongly. Nothing was changed. */
  usage: 2,
  /** It could not be done. The project is as it was before. */
  failed: 3,
} as const;

/** How a command ended. What it says goes to the error output unless it is `ok`. */
export interface Result {
  readonly code: (typeof exitCode)[keyof typeof exitCode];
  readonly output: string;
  /** The same for a program. With `--json` this is written, always to the standard output. */
  readonly data?: unknown;
}

/** Ends a command. The message is all that a person sees. */
export class Stop extends Error {
  readonly code: Result["code"];
  constructor(message: string, code: Result["code"] = exitCode.failed) {
    super(message);
    this.code = code;
  }
}

/** `2 files`, `1 file`. */
export const count = (number: number, one: string, many = `${one}s`) =>
  `${number.toLocaleString("en")} ${number === 1 ? one : many}`;

/** Columns, each as wide as its longest cell. Numbers stand at the end of theirs. */
export function columns(rows: readonly (readonly (string | number)[])[], indent = "  "): string {
  const widths = rows.reduce<number[]>(
    (found, row) => row.map((cell, at) => Math.max(found[at] ?? 0, String(cell).length)),
    [],
  );
  return rows
    .map((row) =>
      row
        .map((cell, at) =>
          typeof cell === "number"
            ? String(cell).padStart(widths[at] ?? 0)
            : cell.padEnd(widths[at] ?? 0),
        )
        .join("  ")
        .trimEnd(),
    )
    .map((line) => `${indent}${line}\n`)
    .join("");
}
