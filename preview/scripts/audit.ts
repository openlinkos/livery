import { readFileSync } from "node:fs";
import { styles } from "../src/styles.ts";
import { measure, type StyleToMeasure } from "./measure.ts";

/**
 * Holds every style to the checks of the specification that a script can judge, and prints what it measured.
 *
 *   pnpm audit-styles
 */
for (const { id } of styles) {
  const style = JSON.parse(
    readFileSync(new URL(`../../styles/${id}/style.json`, import.meta.url), "utf8"),
  ) as StyleToMeasure;
  console.log(`\n${id}\n`);
  for (const { check, what, measured, wrong } of await measure(style)) {
    console.log(`${wrong.length === 0 ? "pass" : "FAIL"}  ${check}: ${what}. ${measured}`);
    for (const one of [...new Set(wrong)].slice(0, 30)) console.log(`        ${one}`);
    if (wrong.length > 0) process.exitCode = 1;
  }
}
