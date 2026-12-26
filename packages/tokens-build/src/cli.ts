import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { toCss, toValues } from "./css.ts";
import { TokenError } from "./error.ts";
import { loadResolver, readJson } from "./resolver.ts";

const usage = `Usage: livery-tokens <resolver.json> --layer <name> --out <file.css> [--manifest <manifest.json>]

Writes the tokens of a DTCG 2025.10 resolver document as CSS custom properties.
With --manifest it also copies a style's manifest beside the CSS file and adds the values of the tokens.
`;

function main(): number {
  let args: {
    positionals: string[];
    values: { layer?: string; out?: string; manifest?: string };
  };
  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        layer: { type: "string" },
        out: { type: "string" },
        manifest: { type: "string" },
      },
    });
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n\n${usage}`);
    return 2;
  }
  const { positionals, values } = args;
  const [file] = positionals;
  if (file === undefined || positionals.length !== 1 || !values.layer || !values.out) {
    process.stderr.write(usage);
    return 2;
  }
  try {
    const document = loadResolver(file);
    const css = toCss(document, { layer: values.layer });
    const manifest = values.manifest && {
      ...readJson(values.manifest),
      values: toValues(document),
    };
    mkdirSync(dirname(values.out), { recursive: true });
    writeFileSync(values.out, css);
    if (manifest) {
      const copy = join(dirname(values.out), "manifest.json");
      writeFileSync(copy, `${JSON.stringify(manifest, null, 2)}\n`);
    }
    return 0;
  } catch (error) {
    if (!(error instanceof TokenError)) throw error;
    process.stderr.write(`livery-tokens: ${error.message}\n`);
    return 1;
  }
}

process.exitCode = main();
