// What a style may do and a check has refused once, with the fault beside it that the check is for.
import "@openlinkos/livery/base.css";
import { checks, contractChecks, suites } from "@openlinkos/livery-conformance";
import { afterEach, expect, test } from "vitest";
import { base } from "./base.tsx";

const cases = {
  "all pages begin where a wide one begins": {
    check: "Page/look",
    allowed: `[data-livery="page"]:not([data-width="full"]) {
      --_start: max(var(--lv-space-wide), (100% - var(--lv-size-wide)) / 2);
      padding-inline: var(--_start) max(var(--lv-space-wide), 100% - var(--_start) - var(--_width));
    }`,
    refused: `[data-livery="page"][data-width="wide"] { --_width: var(--lv-size-regular); }`,
    because: 'width "regular" and "wide"',
  },
  "the ring of a link stands around the whole card": {
    check: "Card/focus",
    allowed: `[data-livery="card.link"]:focus-visible { outline: none; }
      [data-livery="card.link"]:focus-visible::after {
        outline: var(--lv-stroke-focus) solid var(--lv-color-focus);
        outline-offset: calc(-2 * var(--lv-stroke-focus));
      }`,
    refused: `[data-livery="card.link"]:focus-visible { outline: none; }`,
    because: 'the focus on "link"',
  },
} as const;

const sheet = new CSSStyleSheet();
const others = document.adoptedStyleSheets;
afterEach(() => {
  document.adoptedStyleSheets = others;
});

function run(id: string, css: string): Promise<void> {
  const check = checks.find((one) => one.id === id);
  if (!check) throw new Error(`there is no check ${id}`);
  sheet.replaceSync(`@layer livery.style { ${css} }`);
  document.adoptedStyleSheets = [...others, sheet];
  return check.run(base);
}

test.each(Object.entries(cases))(
  "%s",
  async (_name, { check, allowed, refused, because }) => {
    await run(check, allowed);
    await expect(run(check, refused)).rejects.toThrow(because);
  },
  60_000,
);

const manyLines = Array.from({ length: 300 }, (_, line) => `line ${line}`);

test.each([
  ["two texts", { before: "", after: manyLines.join("\n") }],
  ["a patch", { patch: ["@@ -0,0 +1,300 @@", ...manyLines.map((line) => `+${line}`)].join("\n") }],
])(
  "the ring around a long comparison is not under its lines: %s",
  async (_, props) => {
    const nothing = { before: undefined, after: undefined };
    const long = { ...suites.diff, base: { ...suites.diff.base, ...nothing, ...props } };
    const focus = contractChecks(long).find(({ id }) => id === "Diff/focus");
    if (!focus) throw new Error("there is no check of the focus");
    await focus.run(base);
  },
  60_000,
);
