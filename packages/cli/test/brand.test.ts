import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { accentIn, brandSheet, coloursOf, tooClose, valuesSetIn } from "../dist/brand.js";
import { colourFrom, contrast, writeColour } from "../dist/colour.js";
import { specificationFor } from "../dist/specification.js";
import { modes, propertyOf, type StyleManifest } from "../dist/style-manifest.js";

const spec = specificationFor(undefined);
const manifestOf = (style: string): StyleManifest =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../../styles/${style}/dist/manifest.json`, import.meta.url)),
      "utf8",
    ),
  );
const colour = (text: string) => {
  const found = colourFrom(text);
  if (!found) throw new Error(`${text} is no colour`);
  return found;
};

test("reads colours as people write them", () => {
  expect(writeColour(colour("#fff"))).toBe("oklch(1 0 89.9)");
  expect(colour("7c3aed")).toEqual(colour("#7C3AED"));
  expect(colour("#7c3aed").hue).toBeCloseTo(293, 0);
  expect(writeColour(colour("oklch(53% 0.2 260 / 50%)"))).toBe("oklch(0.53 0.2 260 / 0.5)");
  expect(colourFrom("purple")).toBeUndefined();
});

test("knows the contrast that WCAG has for two colours", () => {
  const [white, black, grey] = [colour("#fff"), colour("#000"), colour("#767676")];
  expect(contrast(black, white, white)).toBeCloseTo(21, 1);
  expect(contrast(grey, white, white)).toBeCloseTo(4.54, 2);
  // What lets half through on white is as light as what lies between.
  const half = { ...black, alpha: 0.5 };
  expect(contrast(half, white, white)).toBeCloseTo(3.95, 1);
});

describe.each(["folio", "nacre"])("the accent of a project on %s", (style) => {
  const manifest = manifestOf(style);

  test.each(["#7c3aed", "#e11d48", "#0ea5e9", "#facc15", "#111827", "#14b8a6"])(
    "%s can be read everywhere",
    (accent) => {
      const css = brandSheet(accent, manifest, spec);
      expect(accentIn(css)).toBe(accent);
      const set = valuesSetIn(css);
      const roles = manifest.brand?.roles ?? [];
      expect(roles.length).toBeGreaterThan(3);
      for (const mode of modes) {
        expect(Object.keys(set[mode]).sort()).toEqual(roles.map(propertyOf).sort());
        const values = { ...coloursOf(manifest, spec, mode) };
        for (const role of roles) values[role] = colour(set[mode][propertyOf(role)] ?? "");
        expect(tooClose(values, roles, spec, mode)).toEqual([]);
      }
    },
  );

  test("has the lightness of the style and the hue of the project", () => {
    const { light } = valuesSetIn(brandSheet("#7c3aed", manifest, spec));
    const fill = colour(light["--lv-color-accent-fill"] ?? "");
    const own = colour(manifest.values.base["--lv-color-accent-fill"] ?? "");
    expect(fill.hue).toBeCloseTo(293, 0);
    expect(Math.abs(fill.lightness - own.lightness)).toBeLessThan(0.05);
  });
});

test("finds what cannot be read", () => {
  const manifest = manifestOf("folio");
  const values = { ...coloursOf(manifest, spec, "light"), "color.accent.text": colour("#facc15") };
  const [first] = tooClose(values, ["color.accent.text"], spec, "light");
  expect(first).toMatchObject({ mode: "light", role: "color.accent.text", min: 4.5 });
  expect(first?.is).toBeLessThan(2);
});
