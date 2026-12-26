// Runs the conformance suite on a style and writes down what it says, so that the page of the style
// can say it. The result belongs to the files that it was measured with: when one of them changes, the
// page says that the style has changed since.
//
//   node scripts/measure.ts nacre
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export interface Measured {
  readonly passed: number;
  readonly total: number;
  /** The day on which the suite ran. */
  readonly on: string;
}
interface Kept extends Measured {
  /** The files of the style, as one short name. */
  readonly of: string;
}

const root = fileURLToPath(new URL("../..", import.meta.url));
const file = join(root, "site/src/style/measured.json");

/** Everything that a style is made of. */
function filesOf(name: string): string {
  const hash = createHash("sha256");
  const files = globSync("{css,src,tokens,fonts}/**/*.*", { cwd: join(root, "styles", name) });
  for (const one of ["manifest.json", ...files.sort()]) {
    hash.update(one).update(readFileSync(join(root, "styles", name, one)));
  }
  return hash.digest("hex").slice(0, 10);
}

const kept = (): Readonly<Record<string, Kept>> =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};

/** The last result of each style, and whether a file of the style has changed since. */
export function results(): Readonly<Record<string, Measured & { readonly isOld: boolean }>> {
  const there = Object.entries(kept()).filter(([name]) => existsSync(join(root, "styles", name)));
  return Object.fromEntries(
    there.map(([name, { of, ...result }]) => [name, { ...result, isOld: filesOf(name) !== of }]),
  );
}

function measure(name: string): void {
  const folder = mkdtempSync(join(tmpdir(), "livery-measure-"));
  const out = join(folder, "result.json");
  const of = filesOf(name);
  // The suite is the same for every style. What a style tests about itself is not a part of it.
  const suite = ["conformance.", "pages-"].map((file) => `styles/${name}/test/${file}`);
  spawnSync(
    "pnpm",
    [
      ...["exec", "vitest", "run", "--project", "styles", ...suite],
      ...["--reporter", "default", "--reporter", "json", "--outputFile", out],
    ],
    { cwd: root, stdio: "inherit" },
  );
  const { numPassedTests: passed, numFailedTests: failed } = JSON.parse(readFileSync(out, "utf8"));
  rmSync(folder, { recursive: true });
  const on = new Date().toISOString().slice(0, 10);
  const all = { ...kept(), [name]: { passed, total: passed + failed, on, of } };
  writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
  console.log(`${name}: ${passed} of ${passed + failed} checks pass.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , name] = process.argv;
  if (!name || !existsSync(join(root, "styles", name))) {
    console.error("Which style? node scripts/measure.ts nacre");
    process.exit(2);
  }
  measure(name);
}
