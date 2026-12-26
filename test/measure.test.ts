import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { measure, type StyleToMeasure } from "../preview/scripts/measure.ts";
import { styles } from "../preview/src/styles.ts";

/** Every screen at both widths, light and dark, held to the checks of the specification that a script can judge. */
describe.each(styles)("$name", ({ id }) => {
  it("keeps what the specification asks for and what it promises itself", {
    timeout: 300_000,
  }, async () => {
    const style = JSON.parse(readFileSync(`styles/${id}/style.json`, "utf8")) as StyleToMeasure;
    const wrong = (await measure(style)).filter((one) => one.wrong.length > 0);
    expect(
      wrong.map((one) => `${one.check}: ${[...new Set(one.wrong)].slice(0, 8).join(" | ")}`),
    ).toEqual([]);
  });
});
