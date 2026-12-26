import { existsSync, readFileSync } from "node:fs";
import { components, constants, hyphenate } from "@openlinkos/livery-spec";
import { expect, test } from "vitest";

const read = (path: string) => readFileSync(new URL(`../css/${path}`, import.meta.url), "utf8");
const names = Object.keys(components).map(hyphenate);

// What the conformance suite checks of a style, it checks of these sheets as well. Here is what only
// holds for the base: every component has its own sheet and stays inside it.
test.each(names)("components/%s.css is about this component only", (name) => {
  expect(existsSync(new URL(`../css/components/${name}.css`, import.meta.url))).toBe(true);
  const css = read(`components/${name}.css`).replaceAll(/\/\*.*?\*\//gs, "");
  expect(css).toMatch(/^\s*@layer livery\.components \{/);
  expect(css.match(/^@layer/gm)).toHaveLength(1);
  const parts = [...css.matchAll(/data-livery="([\w-]+)/g)].map(([, part]) => part);
  expect(new Set(parts)).toEqual(new Set([name]));
  for (const [, keyframes] of css.matchAll(/@keyframes ([\w-]+)/g)) {
    expect(keyframes).toMatch(new RegExp(`^livery-${name}-`));
  }
  const rules = css.replaceAll(/@keyframes [\w-]+ \{.*?\n {2}\}/gs, "");
  const selectors = [...rules.matchAll(/^ {2,4}([[:*&.a-z][^;{}]*)\{/gm)].map(([, s = ""]) =>
    s.trim(),
  );
  for (const selector of selectors) {
    // Not at a comma in brackets, as in `:not([data-a], [data-b])`.
    for (const one of selector.split(/,\s+(?![^(]*\))/)) expect(one).toMatch(/^\[data-livery=/);
  }
});

test("the layers are written as the specification says", () => {
  const written = [...read("constants.css").matchAll(/--lv-layer-(\w+): (\d+)/g)].map(
    ([, name, value]) => [name, Number(value)],
  );
  const wanted = Object.entries(constants.layers).map(([name, { value }]) => [name, value]);
  expect(written).toEqual(wanted);
});
