import { qrCode } from "@openlinkos/livery-spec";
import jsqr from "jsqr";
import { expect } from "vitest";
import { getPart, inEach, mount } from "../mount.ts";
import { picture } from "../picture.ts";
import { defineSuite } from "../suite.ts";

/** Its types say that the function is the `default` of the module. It is the module itself. */
const readPicture = jsqr as unknown as typeof jsqr.default;

const base = {
  label: "Code for the authenticator app",
  value: "otpauth://totp/Example:ada?secret=EXAMPLEONLY&issuer=Example",
};
const root = () => getPart(qrCode, "root");

/** What a camera reads that does not know pictures that are light on dark. */
async function read(): Promise<string> {
  const { data, width, height } = await picture();
  return readPicture(data, width, height, { inversionAttempts: "dontInvert" })?.data ?? "nothing";
}

export const qrCodeSuite = defineSuite(qrCode, {
  base,
  checks: {
    read: {
      requires: "is read by a camera, in light and dark, also when the text is long or not English",
      async run(target) {
        for (const value of [
          base.value,
          "短",
          `https://console.example.com/join/${"x".repeat(200)}`,
        ]) {
          await mount(target, "QrCode", { ...base, value });
          await inEach("mode", async (mode) => {
            expect(await read(), mode).toBe(value);
          });
        }
      },
    },
    "too long": {
      requires: "stays an empty square when the text does not fit into any picture",
      async run(target) {
        const complain = console.error;
        console.error = () => {};
        try {
          await mount(target, "QrCode", { ...base, value: "x".repeat(5000) });
          expect(root(), "the picture").toHaveRole("img");
          expect(await read(), "what is read").toBe("nothing");
        } finally {
          console.error = complain;
        }
      },
    },
    changes: {
      requires: "is drawn anew when the text changes",
      async run(target) {
        const { update } = await mount(target, "QrCode", base);
        await update({ ...base, value: "https://console.example.com/join/2" });
        expect(await read(), "after the change").toBe("https://console.example.com/join/2");
      },
    },
    narrow: {
      requires: "is a square, and becomes smaller where there is less room",
      async run(target) {
        await mount(target, "QrCode", base, { narrow: true });
        const { width, height } = root().getBoundingClientRect();
        expect(width, "width and height").toBeCloseTo(height, 0);
        expect(width, "width").toBeLessThanOrEqual(window.innerWidth);
        expect(await read(), "in a narrow window").toBe(base.value);
      },
    },
    name: {
      requires: "is one image with the label as its name",
      async run(target) {
        await mount(target, "QrCode", base);
        expect(root().getAttribute("role"), "role").toBe("img");
        expect(root().getAttribute("aria-label"), "name").toBe(base.label);
      },
    },
  },
});
