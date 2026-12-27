import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Served, servePreview } from "../preview/scripts/serve.ts";
import { styles } from "../preview/src/styles.ts";
import { pressEverything } from "./press.ts";

let served: Served;
beforeAll(async () => {
  served = await servePreview();
});
afterAll(() => served.close());

/** Whoever tries a style in its example application finds nothing there that only looks as if it worked. */
describe.each(styles)("everything that can be pressed does something", ({ id }) => {
  it.each([1440, 390] as const)(`${id} at %i`, { timeout: 25 * 60_000 }, async (width) => {
    const { presses, states, wrong } = await pressEverything(served, id, width);
    console.log(`${id} at ${width}: ${presses} presses in ${states} states`);
    expect(wrong).toEqual([]);
    // Fewer would mean that the way into the application was not found.
    expect(presses).toBeGreaterThan(500);
  });
});
