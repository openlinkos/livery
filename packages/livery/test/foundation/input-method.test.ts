import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { isOfInputMethod } from "../../dist/foundation/keys.js";

const source = join(import.meta.dirname, "../../src");

test("knows the Enter that ends a word in every order of events", () => {
  expect(isOfInputMethod({ isComposing: true, keyCode: 13 }), "Chrome, Firefox").toBe(true);
  expect(isOfInputMethod({ isComposing: false, keyCode: 229 }), "Safari").toBe(true);
  const given = { keyCode: 13, nativeEvent: { isComposing: true } };
  expect(isOfInputMethod(given), "an event of React").toBe(true);
  expect(isOfInputMethod({ isComposing: false, keyCode: 13 }), "Enter").toBe(false);
});

test("nothing decides about an input method on its own", () => {
  const files = readdirSync(source, { recursive: true, encoding: "utf8" });
  const own = files.filter(
    (file) =>
      /\.tsx?$/.test(file) && /isComposing|keyCode/.test(readFileSync(join(source, file), "utf8")),
  );
  expect(own).toEqual(["foundation/keys.ts"]);
});
