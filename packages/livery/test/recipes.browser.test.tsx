import "@openlinkos/livery/base.css";
import { checks } from "@openlinkos/livery-conformance";
import { afterAll, beforeAll, expect, test } from "vitest";
import motionDocument from "../../../docs/spec/motion.md?raw";
import { base } from "./base.tsx";

// All recipes for movement at once, as the sheet of a style would have them. Whoever copies them
// has a style that still conforms.

const [, recipes = ""] = motionDocument.split("\n## Recipes\n");
const rules = [...recipes.matchAll(/^```css\n(.*?)^```$/gms)].map(([, css = ""]) => css).join("\n");
const sheet = document.createElement("style");
sheet.textContent = `@layer livery.style { ${rules} }`;

beforeAll(() => document.head.append(sheet));
afterAll(() => sheet.remove());

const touched = [...new Set(rules.match(/(?<=\[data-livery=")[a-z-]+/g))].map((name) =>
  name.replaceAll(/(^|-)(\w)/g, (_, _dash, letter: string) => letter.toUpperCase()),
);
const wanted = ["look", "visible", "moments", "movement", "less", "settles"];
const asked = checks.filter(({ id }) => {
  const [component = "", check = ""] = id.split("/");
  return touched.includes(component) && wanted.includes(check);
});

test("the recipes are about components that exist", () => {
  expect(asked).toHaveLength(touched.length * wanted.length);
});

test.each(asked.map((check) => [check.id, check] as const))(
  "with every recipe: %s",
  async (_, check) => {
    await check.run(base);
  },
  60_000,
);
