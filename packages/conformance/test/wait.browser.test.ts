import { expect, test } from "vitest";
import { poll } from "../dist/wait.js";

test("what comes later is waited for", async () => {
  let there = false;
  setTimeout(() => {
    there = true;
  }, 200);
  await poll(() => there, { message: "it" }).toBe(true);
  await poll(() => there, { message: "it" }).not.toBe(false);
});

test("what never comes is given up after its turns, with what was looked at", async () => {
  let looked = 0;
  const never = () => {
    looked += 1;
    return false;
  };
  const start = performance.now();
  await expect(poll(never, { message: "the end", turns: 3 }).toBe(true)).rejects.toThrow("the end");
  expect(looked, "at once, and after each turn").toBe(4);
  expect(performance.now() - start, "milliseconds").toBeGreaterThanOrEqual(149);
});

test("what cannot be read is waited for, and named when it never can", async () => {
  let looked = 0;
  const gone = () => {
    looked += 1;
    if (looked < 3) throw new Error("there is no such part");
    return "here";
  };
  await poll(gone, { message: "the part" }).toBe("here");
  looked = -10;
  await expect(poll(gone, { message: "the part", turns: 2 }).toBe("here")).rejects.toThrow(
    "the part: there is no such part",
  );
});
