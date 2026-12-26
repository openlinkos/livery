import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadResolver, toCss, toValues } from "@openlinkos/livery-tokens-build";
import { afterAll, beforeAll, expect, test } from "vitest";

let folder: string;
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "livery-tokens-"));
});
afterAll(() => {
  rmSync(folder, { recursive: true });
});

function write(name: string, content: unknown): string {
  const file = join(folder, name);
  writeFileSync(file, JSON.stringify(content));
  return file;
}

const px = (value: number) => ({ value, unit: "px" });
const oklch = (...components: number[]) => ({ colorSpace: "oklch", components });

function load(tokens: object, modifiers: object = {}) {
  const file = write("test.resolver.json", {
    version: "2025.10",
    sets: { base: { sources: [tokens] } },
    modifiers,
    resolutionOrder: [
      { $ref: "#/sets/base" },
      ...Object.keys(modifiers).map((name) => ({ $ref: `#/modifiers/${name}` })),
    ],
  });
  return loadResolver(file);
}

const build = (tokens: object, modifiers: object = {}) =>
  toCss(load(tokens, modifiers), { layer: "livery.style" });

function properties(css: string, selector: string): Record<string, string> {
  const body = css.split(`${selector} {`)[1]?.split("}")[0] ?? "";
  return Object.fromEntries(
    body
      .split(";")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.split(/:\s(.*)/s).slice(0, 2) as [string, string]),
  );
}

test("writes every token type", () => {
  const css = build({
    color: {
      $type: "color",
      ink: { $value: oklch(0.2, 0.01, 264) },
      veil: { $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.5, hex: "#000000" } },
      white: { $value: { colorSpace: "hsl", components: ["none", 0, 100] } },
    },
    size: { $type: "dimension", gap: { $value: px(8) } },
    font: {
      sans: { $type: "fontFamily", $value: ["Some Face", "sans-serif"] },
      strong: { $type: "fontWeight", $value: "semi-bold" },
    },
    time: { $type: "duration", $value: { value: 0.2, unit: "s" } },
    ease: { $type: "cubicBezier", $value: [0.5, 0, 1, 1] },
    ratio: { $type: "number", $value: 1.5 },
    line: { $type: "strokeStyle", $value: "dashed" },
    edge: {
      $type: "border",
      $value: { color: "{color.ink}", width: px(1), style: "{line}" },
    },
    move: {
      $type: "transition",
      $value: { duration: "{time}", delay: { value: 0, unit: "ms" }, timingFunction: "{ease}" },
    },
    lift: {
      $type: "shadow",
      $value: [
        { color: "{color.veil}", offsetX: px(0), offsetY: px(1), blur: px(2), spread: px(0) },
        {
          color: "{color.ink}",
          offsetX: px(0),
          offsetY: px(0),
          blur: px(0),
          spread: px(1),
          inset: true,
        },
      ],
    },
    fade: {
      $type: "gradient",
      $value: [
        { color: "{color.ink}", position: 0 },
        { color: "{color.white}", position: 0.5 },
      ],
    },
    body: {
      $type: "typography",
      $value: {
        fontFamily: "{font.sans}",
        fontSize: { value: 0.875, unit: "rem" },
        fontWeight: 400,
        letterSpacing: px(0),
        lineHeight: "{ratio}",
      },
    },
  });

  expect(properties(css, ":root")).toEqual({
    "--lv-color-ink": "oklch(0.2 0.01 264)",
    "--lv-color-veil": "color(srgb 0 0 0 / 0.5)",
    "--lv-color-white": "hsl(none 0 100)",
    "--lv-size-gap": "8px",
    "--lv-font-sans": '"Some Face", sans-serif',
    "--lv-font-strong": "600",
    "--lv-time": "0.2s",
    "--lv-ease": "cubic-bezier(0.5, 0, 1, 1)",
    "--lv-ratio": "1.5",
    "--lv-line": "dashed",
    "--lv-edge": "1px var(--lv-line) var(--lv-color-ink)",
    "--lv-move": "var(--lv-time) var(--lv-ease) 0ms",
    "--lv-lift": "0px 1px 2px 0px var(--lv-color-veil), inset 0px 0px 0px 1px var(--lv-color-ink)",
    "--lv-fade": "var(--lv-color-ink) 0%, var(--lv-color-white) 50%",
    "--lv-body-font-family": "var(--lv-font-sans)",
    "--lv-body-font-size": "0.875rem",
    "--lv-body-font-weight": "400",
    "--lv-body-letter-spacing": "0px",
    "--lv-body-line-height": "var(--lv-ratio)",
  });
  expect(css).toContain("@layer livery.style {");
});

test("follows $root, inherited types and references to typography", () => {
  const css = build({
    color: {
      $type: "color",
      accent: { $root: { $value: oklch(0.5, 0.2, 20) }, soft: { $value: "{color.accent.$root}" } },
    },
    body: {
      $type: "typography",
      $value: {
        fontFamily: "serif",
        fontSize: px(14),
        fontWeight: 400,
        letterSpacing: px(0),
        lineHeight: 1.4,
      },
    },
    label: { $value: "{body}" },
  });
  const root = properties(css, ":root");
  expect(root["--lv-color-accent"]).toBe("oklch(0.5 0.2 20)");
  expect(root["--lv-color-accent-soft"]).toBe("var(--lv-color-accent)");
  expect(root["--lv-label-font-size"]).toBe("var(--lv-body-font-size)");
});

const twoModes = {
  mode: {
    contexts: {
      light: [],
      dark: [{ color: { ground: { $type: "color", $value: oklch(0.1, 0, 0) } } }],
    },
    default: "light",
  },
};

test("writes light and dark, with what refers to a changed token", () => {
  const css = build(
    {
      color: {
        $type: "color",
        ground: { $value: oklch(1, 0, 0) },
        sheet: { $value: "{color.ground}" },
        ink: { $value: oklch(0.2, 0, 0) },
      },
    },
    twoModes,
  );
  const dark = {
    "color-scheme": "dark",
    "--lv-color-ground": "oklch(0.1 0 0)",
    "--lv-color-sheet": "var(--lv-color-ground)",
  };
  expect(properties(css, '[data-mode="dark"]')).toEqual(dark);
  expect(properties(css, ":root:not([data-mode])")).toEqual(dark);
  expect(css).toContain("@media (prefers-color-scheme: dark)");
  expect(properties(css, '[data-mode="light"]')).toEqual({
    "color-scheme": "light",
    "--lv-color-ground": "oklch(1 0 0)",
    "--lv-color-sheet": "var(--lv-color-ground)",
  });
});

test("lists the values with references followed, and for other contexts what differs", () => {
  const tokens = {
    color: {
      $type: "color",
      ground: { $value: oklch(1, 0, 0) },
      sheet: { $value: "{color.ground}" },
      ink: { $value: oklch(0.2, 0, 0) },
    },
  };
  expect(toValues(load(tokens, twoModes))).toEqual({
    base: {
      "--lv-color-ground": "oklch(1 0 0)",
      "--lv-color-sheet": "oklch(1 0 0)",
      "--lv-color-ink": "oklch(0.2 0 0)",
    },
    dark: { "--lv-color-ground": "oklch(0.1 0 0)", "--lv-color-sheet": "oklch(0.1 0 0)" },
  });
});

test("takes the tracking of Latin type away from Chinese, Japanese and Korean", () => {
  const type = (letterSpacing: object) => ({
    $type: "typography",
    $value: {
      fontFamily: "serif",
      fontSize: px(20),
      fontWeight: 400,
      letterSpacing,
      lineHeight: 1,
    },
  });
  const css = build({ title: type(px(-0.4)), body: type(px(0)) });
  expect(properties(css, ":lang(zh), :lang(ja), :lang(ko)")).toEqual({
    "--lv-title-letter-spacing": "0px",
  });
});

test("refuses two modifiers that change one token", () => {
  const changed = { color: { ground: { $type: "color", $value: oklch(0.5, 0, 0) } } };
  expect(() =>
    build(
      { color: { ground: { $type: "color", $value: oklch(1, 0, 0) } } },
      { ...twoModes, contrast: { contexts: { normal: [], high: [changed] }, default: "normal" } },
    ),
  ).toThrow("--lv-color-ground is changed by both mode and contrast");
});

const paint = (lightness: number) => ({ $type: "color", $value: oklch(lightness, 0, 0) });
const onElement = { "com.github.openlinkos.livery": { within: true } };

test("lets a modifier within the page win over the others, whatever the page has", () => {
  const modifiers = {
    mode: {
      contexts: { light: [], dark: [{ screen: { ground: paint(0.1) } }] },
      default: "light",
    },
    palette: {
      contexts: {
        own: [],
        // The same as in light. In a dark page it is another one all the same.
        light: [{ screen: { ground: paint(1), ink: paint(0.2) } }],
        plain: [{ screen: { ground: paint(0.9) } }],
      },
      default: "own",
      $extensions: onElement,
    },
  };
  const tokens = {
    screen: {
      ground: paint(1),
      ink: paint(0.3),
      edge: { $type: "color", $value: "{screen.ground}" },
      line: paint(0.5),
    },
  };
  const css = build(tokens, modifiers);
  expect(properties(css, '[data-palette="light"]')).toEqual({
    "--lv-screen-ground": "oklch(1 0 0)",
    "--lv-screen-ink": "oklch(0.2 0 0)",
    "--lv-screen-edge": "var(--lv-screen-ground)",
  });
  expect(properties(css, '[data-palette="plain"]')).toMatchObject({
    "--lv-screen-ground": "oklch(0.9 0 0)",
    "--lv-screen-ink": "oklch(0.3 0 0)",
  });
  expect(css, "a block for the default").not.toContain('data-palette="own"');
  expect(toValues(load(tokens, modifiers))).toMatchObject({
    dark: { "--lv-screen-ground": "oklch(0.1 0 0)" },
    palette: { light: { "--lv-screen-ink": "oklch(0.2 0 0)" } },
  });
});

test("refuses a modifier within the page that leaves a token to the mode in one context", () => {
  expect(() =>
    build(
      { screen: { ground: paint(1) } },
      {
        mode: {
          contexts: { light: [], dark: [{ screen: { ground: paint(0.1) } }] },
          default: "light",
        },
        palette: {
          contexts: { own: [], dark: [{ screen: { ground: paint(0.2) } }], empty: [] },
          default: "own",
          $extensions: onElement,
        },
      },
    ),
  ).toThrow("--lv-screen-ground: palette is within the page, so empty has to give it a value");
});

test("reads sets from files beside the document", () => {
  write("space.tokens.json", { space: { $type: "dimension", small: { $value: px(4) } } });
  const file = write("files.resolver.json", {
    version: "2025.10",
    sets: { base: { sources: [{ $ref: "space.tokens.json" }] } },
    resolutionOrder: [{ $ref: "#/sets/base" }],
  });
  expect(toCss(loadResolver(file), { layer: "livery.tokens" })).toContain("--lv-space-small: 4px;");
});

const color = { $type: "color" };
test.each<[string, object, string]>([
  ["a missing type", { a: { $value: 1 } }, "a: no $type"],
  ["an unknown type", { a: { $type: "size", $value: 1 } }, 'unknown $type "size"'],
  ["a missing target", { a: { ...color, $value: "{b}" } }, 'no token is named "b"'],
  [
    "a circle",
    { a: { ...color, $value: "{b}" }, b: { ...color, $value: "{a}" } },
    "circular reference: a -> b -> a",
  ],
  [
    "a circle through a composite value",
    {
      a: {
        $type: "shadow",
        $value: [{ color: "{b}", offsetX: px(0), offsetY: px(0), blur: px(0), spread: px(0) }],
      },
      b: { $type: "shadow", $value: "{a}" },
    },
    '"b" is a shadow, where a color is needed',
  ],
  [
    "a reference to another type",
    { a: { ...color, $value: "{b}" }, b: { $type: "number", $value: 1 } },
    "a: is a color but refers to b, a number",
  ],
  ["a unit CSS has and DTCG has not", { a: { $type: "dimension", $value: "1em" } }, "a dimension"],
  ["$extends", { a: { $extends: "{b}" } }, '"$extends" is not supported'],
  ["$ref in a value", { a: { ...color, $value: { $ref: "#/b" } } }, "a color needs three"],
  [
    "two names that become one property",
    {
      "a-b": { $type: "number", $value: 1 },
      a: { b: { $type: "number", $value: 2 } },
    },
    "a-b and a.b both become --lv-a-b",
  ],
])("refuses %s", (_, tokens, message) => {
  expect(() => build(tokens)).toThrow(message);
});
