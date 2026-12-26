// Every check of a style passes a correct one and then notices each of the flaws listed for it. The
// correct style is the neutral base, moved into the layer of a style.

import { type ConformanceTarget, styleChecks } from "@openlinkos/livery-conformance";
import {
  type ComponentDefinition,
  components,
  iconNames,
  roleProperties,
  type StyleManifest,
  specVersion,
  tokenRoleNames,
} from "@openlinkos/livery-spec";
import { afterEach, beforeEach, expect, test } from "vitest";
import motionDocument from "../../../docs/spec/motion.md?raw";
import neutral from "../../livery/dist/baseline-tokens.css?raw";

type Change = (manifest: StyleManifest) => unknown;

interface Flaw {
  /** Rules added to the layer of the style. */
  readonly css?: string;
  /** Rules added outside every layer. */
  readonly loose?: string;
  /** A property that the style leaves to the base. */
  readonly without?: string;
  readonly manifest?: Change;
  /** A piece of the failure that shows it was for this reason. */
  readonly because: string;
}

const ansi = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"].flatMap(
  (name) => [name, `bright-${name}`],
);
const light = ":root";
const dark = ':root[data-mode="dark"]';
const root = '[data-livery="button"]';
const shine =
  '@property --sample-light { syntax: "<color>"; inherits: true; initial-value: transparent }';

const flaws: Record<string, Record<string, Flaw>> = {
  "tokens/roles": {
    "a role left to the base": {
      without: "--lv-color-chart-series-3",
      because: "--lv-color-chart-series-3",
    },
    "one property of a type role left to the base": {
      without: "--lv-text-code-line-height",
      because: "--lv-text-code-line-height",
    },
    "a role that is empty in dark": {
      css: `${dark} { --lv-color-focus: ; }`,
      because: "properties without a value in dark",
    },
  },
  "tokens/contrast": {
    "weak text": {
      css: `${light} { --lv-color-text-subtle: oklch(0.8 0 0) }`,
      because: "color.text.subtle on",
    },
    "weak text in dark only": {
      css: `${dark} { --lv-color-status-danger-text: oklch(0.4 0.1 25) }`,
      because: "dark",
    },
    "words on a fill that are lost": {
      css: `${light} { --lv-color-primary-on-fill: oklch(0.4 0 0) }`,
      because: "color.primary.on-fill on color.primary.fill",
    },
    "an edge nobody sees": {
      css: `${light} { --lv-color-border-control: oklch(0 0 0 / 0.1) }`,
      because: "color.border.control on",
    },
  },
  "tokens/palettes": {
    "a palette that is not there": {
      css: `[data-palette="soft-light"] { ${["background", "foreground"]
        .map((role) => `--lv-color-terminal-${role}: oklch(0.2 0 0)`)
        .join("; ")} }`,
      because: "soft-light, color.terminal.foreground on color.terminal.background",
    },
    "one for people who need more, with no more": {
      css: '[data-palette="contrast"] { --lv-color-terminal-red: oklch(0.6 0.2 25) }',
      because: "contrast, color.terminal.red on color.terminal.background",
    },
    "a light one on a dark ground": {
      css: `[data-palette="soft-light"] { ${[...ansi, "foreground", "cursor"]
        .map((role) => `--lv-color-terminal-${role}: white`)
        .join(
          "; ",
        )}; --lv-color-terminal-background: black; --lv-color-terminal-selection: black }`,
      because: "palettes on a ground that their name does not say",
    },
    "a soft one with more contrast than the other": {
      css: '[data-palette="soft-dark"] { --lv-color-terminal-foreground: white; --lv-color-terminal-background: black }',
      because: "palettes that should have more contrast than another",
    },
    "one that follows the page": {
      css: `${dark} [data-palette="light"] { --lv-color-terminal-red: oklch(0.45 0.17 25) }`,
      because: "palettes that follow the mode of the page",
    },
  },
  "tokens/fonts": {
    "a font that is not there": {
      css: '[data-font="legible"] { --lv-font-terminal: var(--lv-font-mono) }',
      because: "fonts that are the usual one",
    },
    "a narrow one that is not narrow": {
      css: '[data-font="narrow"] { --lv-font-terminal: "Courier New", monospace }',
      because: "width of a letter of `narrow`",
    },
  },
  "tokens/limits": {
    "controls too small to hit": {
      css: `${light}[data-density="compact"] { --lv-size-control: 20px }`,
      because: "size.control: 20px, at least",
    },
    "movement that makes people wait": {
      css: `${light} { --lv-motion-slow: 0.8s }`,
      because: "motion.slow: 0.8s, at most",
    },
    "lines too close to read": {
      css: `${light} { --lv-text-body-line-height: 1.1 }`,
      because: "text.body: line height 1.1",
    },
    "type too small to read": {
      css: `${light} { --lv-text-caption-font-size: 0.5rem }`,
      because: "text.caption: 0.5rem",
    },
  },
  "tokens/density": {
    "a radius that follows the density": {
      css: `${light}[data-density="compact"] { --lv-radius-panel: 2px }`,
      because: "--lv-radius-panel",
    },
  },
  "tokens/series": {
    "neighbours that look alike": {
      css: `${light} { --lv-color-chart-series-2: oklch(0.5 0.17 275) }`,
      because: "color.chart.series.1 and color.chart.series.2, all cones",
    },
    "neighbours that look alike without red cones": {
      css: `${light} {
        --lv-color-chart-series-1: rgb(190 95 80);
        --lv-color-chart-series-2: rgb(100 120 60);
      }`,
      because: "color.chart.series.1 and color.chart.series.2, protanopia",
    },
  },
  "style/layers": {
    "a rule outside every layer": {
      loose: `${root} { gap: 1px }`,
      because: "in no layer",
    },
    "a rule in a layer of its own": {
      loose: `@layer mine { ${root} { gap: 1px } }`,
      because: "in mine",
    },
    "a token outside every layer": {
      loose: ":root { --lv-space-tight: 1px }",
      because: ":root in no layer",
    },
  },
  "style/selectors": {
    "a part that does not exist": {
      css: '[data-livery="button.arrow"] { gap: 1px }',
      because: 'no part "button.arrow"',
    },
    "a word that does not exist": {
      css: `${root}[data-intent="success"] { gap: 1px }`,
      because: 'no choice [data-intent="success"]',
    },
    "a state of another component": {
      css: `${root}[data-readonly] { gap: 1px }`,
      because: "no state [data-readonly]",
    },
    "a family that does not exist": {
      css: '[data-family="card"] { gap: 1px }',
      because: 'no family "card"',
    },
    "a class": { css: `${root} .words { gap: 1px }`, because: '".words"' },
    "an element": { css: `${root} > svg { gap: 1px }`, because: '"svg"' },
    "an attribute of the library underneath": {
      css: `${root}[aria-busy="true"] { gap: 1px }`,
      because: 'no choice [aria-busy="true"]',
    },
    "how much a person wants to move": {
      css: `:root[data-motion="reduced"] ${root} { gap: 1px }`,
      because: 'no choice [data-motion="reduced"]',
    },
    "a state that a family does not have": {
      css: '[data-family="field"][data-highlighted] { gap: 1px }',
      because: "no state [data-highlighted]",
    },
    "a word that a part does not have": {
      css: '[data-livery="toasts.toast"][data-status="broken"] { gap: 1px }',
      because: 'no choice [data-status="broken"]',
    },
    "the name of another style": {
      css: '[data-other="mark"] { gap: 1px }',
      because: 'no choice [data-other="mark"]',
    },
    "stripes that change while one scrolls": {
      css: '[data-livery="table.row"]:nth-child(even) > [data-livery="table.cell"] { gap: 1px }',
      because: "entries that are counted while only those in view are there",
    },
    "a strange name inside :not()": {
      css: `${root}:not(.words) { gap: 1px }`,
      because: '".words"',
    },
  },
  "style/reach": {
    "a page that is asked for one of its blocks": {
      css: '[data-livery="page"]:has(> [data-livery="page.brand"]) > [data-livery="page.header"] { gap: 1px }',
      because: "on behalf of something below it",
    },
    "a frame that is asked what it does not have": {
      css: '[data-livery="app-shell"]:not(:has([data-livery="nav-list.toggle"])) [data-livery="nav-list"] { gap: 1px }',
      because: "on behalf of something below it",
    },
    "a table that is asked for its rows": {
      css: '[data-livery="table"]:not(:has([data-livery="table.row"])) > [data-livery="table.problem"] { gap: 1px }',
      because: "on behalf of something below it",
    },
    "whatever holds something": {
      css: ':has(> [data-livery="section"]) > [data-livery="callout"] { gap: 1px }',
      because: "on behalf of something below it",
    },
    "a page that is asked in a rule around the rule": {
      css: '[data-livery="page"]:has(> [data-livery="page.brand"]) { > [data-livery="page.header"] { gap: 1px } }',
      because: "on behalf of something below it",
    },
    "marked text everywhere, the root as well": {
      css: "::selection { background: var(--lv-color-selection) }",
      because: "also holds for the root",
    },
    "whatever comes after a part": {
      css: '[data-livery="page.brand"] ~ :last-child { gap: 1px }',
      because: "has no name",
    },
    "whatever comes after a part, inside :not()": {
      css: '[data-livery="section.content"]:not([data-livery="section.head"] + *) { gap: 1px }',
      because: "has no name",
    },
    "what is in the part that comes after another one": {
      css: '[data-livery="nav-list.heading"] + [data-livery="nav-list.list"] [data-livery="nav-list.entry"] { gap: 1px }',
      because: "stands above something else",
    },
  },
  "style/blur": {
    "a blur behind every row": {
      css: '[data-livery="table.row"]::before { backdrop-filter: blur(8px) }',
      because: 'there can be many "table.row"',
    },
    "a blur behind every entry of a family": {
      css: '[data-family="option"] { backdrop-filter: blur(8px) }',
      because: 'there can be many "option"',
    },
    "a blur without an end": {
      css: '[data-livery="dialog"] { backdrop-filter: blur(60px) }',
      because: "60px, at most 32px",
    },
  },
  "style/values": {
    "a literal colour": { css: `${root} { color: #123456 }`, because: "a literal colour" },
    "a literal colour in a shadow": {
      css: `${root} { box-shadow: 0 1px 2px rgb(0 0 0 / 0.2) }`,
      because: "a literal colour",
    },
    "a named colour": { css: `${root} { color: white }`, because: "a named colour" },
    "a named colour that few know": {
      css: `${root} { border: 1px solid rebeccapurple }`,
      because: "a named colour",
    },
    "a named colour behind a private property": {
      css: `${root} { --_ground: navy }`,
      because: "a named colour",
    },
    "a colour of the system where no colours are forced": {
      css: `${root} { color: GrayText }`,
      because: "a named colour",
    },
    "a colour made from a literal one": {
      css: `${root} { color: oklch(from tomato l c h / 0.5) }`,
      because: "a literal colour",
    },
    "a token that does not exist": {
      css: `${root} { color: var(--lv-color-text) }`,
      because: "--lv-color-text, which is no token",
    },
    "a value that no component gives": {
      css: `${root} { opacity: var(--livery-share-of-luck) }`,
      because: "--livery-share-of-luck, which no component gives",
    },
    "a breakpoint of its own": {
      css: `@media (width < 700px) { ${root} { gap: 1px } }`,
      because: "a change at 700px",
    },
    "a picture from elsewhere": {
      css: `${root} { background-image: url("https://example.com/paper.png") }`,
      because: "an address elsewhere",
    },
    "a font from elsewhere": {
      loose: '@font-face { font-family: Far; src: url("https://example.com/far.woff2") }',
      because: "fonts from elsewhere",
    },
    "a side that does not turn around": {
      css: `${root} { margin-left: 4px }`,
      because: "a side that does not turn around",
    },
    "a corner that does not turn around": {
      css: `${root} { border-top-left-radius: 4px }`,
      because: "a side that does not turn around",
    },
    "text that does not turn around": {
      css: `${root} { text-align: left }`,
      because: "a side that does not turn around",
    },
    "a movement that does not turn around": {
      css: `${root} { transform: translateX(12px) }`,
      because: "a movement that does not turn around",
    },
    "the same as a property": {
      css: `${root} { translate: 12px 0 }`,
      because: "a movement that does not turn around",
    },
  },
  "motion/cheap": {
    "everything at once": {
      css: `${root} { transition: all 100ms }`,
      because: "all",
    },
    "everything, without saying so": {
      css: `${root} { transition: var(--lv-motion-fast) var(--lv-ease-enter) }`,
      because: "all",
    },
    "room that grows": {
      css: `${root} { transition: opacity 100ms, padding var(--lv-motion-fast) }`,
      because: "padding",
    },
    "a height in an animation": {
      css: `@keyframes sample-open { from { block-size: 0 } } ${root} { animation: sample-open 100ms }`,
      because: "@keyframes sample-open: block-size",
    },
    "a place that is not a transform": {
      css: `@keyframes sample-fall { from { inset-block-start: 0 } }`,
      because: "@keyframes sample-fall: inset-block-start",
    },
  },
  "motion/inherited": {
    "a colour of the whole frame that changes slowly": {
      css: `${shine} [data-livery="app-shell"] { transition: --sample-light 700ms }`,
      because: '[data-livery="app-shell"]: --sample-light',
    },
    "a colour of the whole page that changes slowly": {
      css: `${shine} :root { transition: opacity 1s, --sample-light var(--lv-motion-slow) }`,
      because: ":root: --sample-light",
    },
    "a figure that all rows read while it counts": {
      css: `${shine} @keyframes sample-turn { from { --sample-light: red } } [data-livery="table.grid"] { animation: sample-turn 900ms cubic-bezier(0, 0, 0.2, 1) }`,
      because: '[data-livery="table.grid"]: --sample-light',
    },
    "the same, said in pieces": {
      css: `${shine} @keyframes sample-turn { from { --sample-light: red } to { --sample-light: blue } } [data-livery="page"] { animation-name: sample-turn; animation-duration: 900ms }`,
      because: '[data-livery="page"]: --sample-light',
    },
  },
  "manifest/valid": {
    "no manifest": { manifest: () => undefined, because: "manifest.json" },
    "a missing icon": {
      manifest: ({ icons, ...rest }) => {
        const { search: _, ...glyphs } = icons.glyphs;
        return { ...rest, icons: { ...icons, glyphs } };
      },
      because: "icons/glyphs must have required property 'search'",
    },
    "two icons that look the same": {
      manifest: ({ icons, ...rest }) => ({
        ...rest,
        icons: { ...icons, glyphs: { ...icons.glyphs, settings: icons.glyphs.search } },
      }),
      because: "search and settings",
    },
    "another version of the specification": {
      manifest: (manifest) => ({ ...manifest, spec: specVersion + 1 }),
      because: "/spec",
    },
    "a word that the schema does not know": {
      manifest: (manifest) => ({ ...manifest, author: "somebody" }),
      because: "author",
    },
    "a font file from elsewhere": {
      manifest: ({ fonts, ...rest }) => ({
        ...rest,
        fonts: { ...fonts, sans: { ...fonts.sans, files: ["https://example.com/far.woff2"] } },
      }),
      because: "/fonts/sans/files/0",
    },
  },
  "manifest/agrees": {
    "another font than the tokens": {
      manifest: ({ fonts, ...rest }) => ({
        ...rest,
        fonts: { ...fonts, sans: { ...fonts.sans, family: "Far" } },
      }),
      because: "first family of font.sans",
    },
    "Chinese left to chance": {
      manifest: ({ fonts, ...rest }) => ({
        ...rest,
        fonts: { ...fonts, mono: { ...fonts.mono, cjk: ["Far Song"] } },
      }),
      because: "families missing in font.mono",
    },
    "another font for terminals than the tokens": {
      manifest: ({ fonts, ...rest }) => ({
        ...rest,
        fonts: {
          ...fonts,
          terminal: { ...fonts.terminal, narrow: { ...fonts.terminal.narrow, family: "Far" } },
        },
      }),
      because: "first family of font.terminal as narrow",
    },
    "values that were not built": {
      manifest: ({ values: _, ...rest }) => rest,
      because: "values that the build did not write",
    },
  },
};

const definitions: readonly ComponentDefinition[] = Object.values(components);
const checks = styleChecks(definitions);

const sheets: HTMLStyleElement[] = [];
function load(css: string): void {
  const sheet = document.createElement("style");
  sheet.textContent = css;
  document.head.append(sheet);
  sheets.push(sheet);
}

beforeEach(() => {
  load(
    "@layer livery.reset, livery.legacy, livery.own, livery.tokens, livery.components, livery.style, livery.brand;",
  );
  load(neutral);
});
afterEach(() => {
  for (const sheet of sheets.splice(0)) sheet.remove();
});

function correctManifest(): StyleManifest {
  const style = getComputedStyle(document.documentElement);
  const base = Object.fromEntries(
    tokenRoleNames
      .flatMap(roleProperties)
      .map((name) => [name, style.getPropertyValue(name).trim()]),
  );
  const read = (value: string) => {
    const [family = "", ...others] = value
      .split(",")
      .map((name) => name.trim().replaceAll('"', ""));
    return { family, files: [], licence: "None needed", cjk: others.slice(-6, -1) };
  };
  const font = (role: "sans" | "mono") => read(base[`--lv-font-${role}`] ?? "");
  const chosen = (name: string) => {
    const terminal = document.body.appendChild(document.createElement("div"));
    terminal.dataset.font = name;
    const value = getComputedStyle(terminal).getPropertyValue("--lv-font-terminal");
    terminal.remove();
    return read(value);
  };
  return {
    name: "sample",
    title: "Sample",
    description: "Exists to prove that the checks of a style can fail.",
    spec: specVersion,
    fonts: {
      sans: font("sans"),
      mono: font("mono"),
      terminal: { legible: chosen("legible"), narrow: chosen("narrow") },
    },
    icons: {
      source: "Straight lines",
      licence: "None needed",
      grid: 200,
      draw: "stroke",
      glyphs: Object.fromEntries(
        iconNames.map((name, index) => [name, [`M0 0L${index} 200`]]),
      ) as unknown as StyleManifest["icons"]["glyphs"],
    },
    values: { base, dark: {}, compact: {}, palette: {} as never, font: {} as never },
  };
}

function targetWith({ css = "", loose = "", without, manifest = (same) => same }: Partial<Flaw>) {
  const own = neutral.replace("@layer livery.tokens", "@layer livery.style");
  load(without ? own.replaceAll(new RegExp(`${without}:[^;]*;`, "g"), "") : own);
  load(
    `@layer livery.style { ${root}[data-intent="danger"]:not([data-busy]):hover { gap: 1px } ${css} }`,
  );
  // The base takes a narrow font that a computer has or has not. A style brings its own.
  load(
    '@font-face { font-family: "Iosevka"; size-adjust: 80%; src: local("Menlo"), local("DejaVu Sans Mono"), local("Liberation Mono"), local("Courier New") }',
  );
  load(loose);
  const target: ConformanceTarget = {
    name: "sample",
    components: {} as never,
    functions: {} as never,
    manifest: manifest(correctManifest()),
  };
  return target;
}

/** What the documents of a style say that it may do. */
const allowed: Record<string, string> = {
  "an element that the style added": '[data-sample="mark"] { gap: 1px }',
  "the pressed look of a button": `${root}:active { gap: 1px }`,
  "a colour made from a token": `${root} { background: oklch(from var(--lv-color-accent-fill) l c h / 0.1) }`,
  "a mixture of tokens": `${root} { background: color-mix(in oklab, var(--lv-color-accent-fill) 20%, transparent) }`,
  "a colour made from the one around it": `${root} { background: rgb(from currentcolor r g b / 0.1) }`,
  "a container of any width": `@container (width < 20rem) { ${root} { gap: 1px } }`,
  "a window at a breakpoint": `@media (width < 40rem) { ${root} { gap: 1px } }`,
  "a colour of the system where colours are forced": `@media (forced-colors: active) { ${root} { background: Highlight; color: HighlightText } }`,
  "a page that is asked for itself":
    '[data-livery="page"]:has(> [data-livery="page.brand"]) { --sample-page: alone } @container style(--sample-page: alone) { [data-livery="page"] > [data-livery="page.header"] { gap: 1px } }',
  "a small part that is asked for what is in it":
    '[data-livery="identity"]:has([data-livery="identity.description"]) [data-livery="identity.mark"] { gap: 1px }',
  "a part that is asked for what comes after it":
    '[data-livery="filter-bar"]:has(~ [data-livery="table"]) { gap: 1px }',
  "marked text everywhere but on the root":
    ":not(:root)::selection { background: var(--lv-color-selection) }",
  "the part after another one":
    '[data-livery="app-shell.sidebar"] + [data-livery="app-shell.main"] { gap: 1px }',
  "a blur behind the one bar": '[data-livery="app-shell.bar"] { backdrop-filter: blur(20px) }',
  "every second row by its state": '[data-livery="table.row"][data-even] { gap: 1px }',
  "every second entry of a list that is all there":
    '[data-livery="fact-list.fact"]:nth-child(even) { gap: 1px }',
  "words that are also names of colours": `${root} { content: "red"; animation-name: orange-glow; rotate: calc(tan(20deg) * 1deg) }`,
  "a movement up and down": `${root}:active { translate: 0 1px }`,
  "a movement for each direction": `${root}:dir(rtl) { translate: -4px }`,
  "tokens set again on another ground":
    '[data-livery="table.header"] { --lv-color-focus: var(--lv-color-surface-page); background: var(--lv-color-surface-inverse) }',
  "a part that opens to its height":
    '[data-livery="collapsible.content"] { transition: block-size 100ms, opacity 100ms }',
  "a line that grows beside everything": `@keyframes sample-line { from { inline-size: 0 } } ${root}::after { animation: sample-line 100ms }`,
  "a movement of what is only drawn": `${root} { transition: opacity var(--lv-motion-fast) cubic-bezier(0, 0, 0.2, 1), --sample-ground 1s, border-color 1s }`,
  "a light that turns to another colour where it is drawn": `${shine} [data-livery="app-shell"]::before, [data-livery="page-header.icon"] { transition: --sample-light 700ms }`,
  "a table that says for a while that it is new": `@property --sample-new { syntax: "<number>"; inherits: true; initial-value: 0 } @keyframes sample-new { from, to { --sample-new: 1 } } [data-livery="table.grid"] { animation: sample-new 900ms }`,
  "a table that says it in two steps": `@property --sample-new { syntax: "<number>"; inherits: true; initial-value: 0 } @keyframes sample-new { from { --sample-new: 1 } to { --sample-new: 0 } } [data-livery="table"] { animation: sample-new 1s step-end both }`,
  "something in the middle": `${root}::after { inset-inline-start: 50%; translate: -50% }`,
};
const read = checks.filter(({ id }) => id.startsWith("style/") || id.startsWith("motion/"));
test.each(Object.entries(allowed))("a style may have: %s", async (_, css) => {
  const target = targetWith({ css });
  for (const check of read) await check.run(target);
});

test("the recipes for movement are what a style may have", async () => {
  // What stands under it is about the mechanism, and shows rules of the base.
  const [, recipes = ""] = motionDocument.split("\n## Recipes\n");
  const blocks = [...recipes.matchAll(/^```css\n(.*?)^```$/gms)].map(([, css = ""]) => css);
  expect(blocks.length).toBeGreaterThan(10);
  const target = targetWith({ css: blocks.join("\n") });
  for (const check of read) await check.run(target);
});

test("every check of a style has flaws to notice", () => {
  expect(Object.keys(flaws)).toEqual(checks.map(({ id }) => id));
});

for (const check of checks) {
  test(`${check.id} passes a correct style`, () => check.run(targetWith({})));
  test.each(Object.entries(flaws[check.id] ?? {}))(`${check.id} notices: %s`, async (_, flaw) => {
    await expect(check.run(targetWith(flaw))).rejects.toThrow(flaw.because);
  });
}

test("a check leaves the document as it was, even when it fails", async () => {
  const target = targetWith({ css: `${light} { --lv-color-text-subtle: white }` });
  const contrast = checks.find(({ id }) => id === "tokens/contrast");
  await expect(contrast?.run(target)).rejects.toThrow();
  expect({ ...document.documentElement.dataset }).toEqual({});
});
