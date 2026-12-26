import { readFileSync } from "node:fs";
import { exitCode } from "./result.ts";
import { run } from "./run.ts";

const { version } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { version: string };

const args = process.argv.slice(2);
const result = await run(args, {
  folder: process.cwd(),
  version,
  tell: (what) => process.stderr.write(`${what}\n`),
});
const forPrograms = args.includes("--json");
(result.code === exitCode.ok || forPrograms ? process.stdout : process.stderr).write(result.output);
process.exitCode = result.code;
