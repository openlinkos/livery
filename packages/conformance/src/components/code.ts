import { code } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount, narrowWindow } from "../mount.ts";
import { withClipboard } from "../shared/clipboard.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { children: "10.0.0.4" };
const root = () => getPart(code, "root");
const text = () => getPart(code, "text");

export const codeSuite = defineSuite(code, {
  base,
  checks: {
    semantics: {
      requires: "is code, is not translated, and runs from left to right in every language",
      async run(target) {
        await mount(target, "Code", base);
        expect(text().tagName).toBe("CODE");
        expect(text().textContent).toBe("10.0.0.4");
        expect(text().translate, "translated").toBe(false);
        document.documentElement.dir = "rtl";
        try {
          expect(getComputedStyle(text()).direction, "in a page from right to left").toBe("ltr");
        } finally {
          document.documentElement.removeAttribute("dir");
        }
      },
    },
    copy: {
      requires: "copies the whole text with a button named after it, when asked to",
      async run(target) {
        await mount(target, "Code", base);
        expect(root().querySelector("button"), "button without copy").toBeNull();
        const long = "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
        for (const children of [base.children, long]) {
          await mount(target, "Code", { children, copy: true });
          const button = root().querySelector("button");
          if (!button) throw new Error("there is no button");
          expect(button).toHaveAccessibleName(expect.stringContaining(children.slice(0, 8)));
          const { length } = button.getAttribute("aria-label") ?? "";
          expect(length, "length of the name of the button").toBeLessThan(40);
          await withClipboard(async (written) => {
            await userEvent.click(button);
            await poll(() => written).toEqual([children]);
          });
        }
      },
    },
    long: {
      requires: "keeps every character in view in a window of 320 pixels",
      async run(target) {
        const children = "registry.example.com/platform/api-gateway@sha256:".padEnd(160, "9f86d0");
        for (const copy of [false, true]) {
          await mount(target, "Code", { children, copy }, { narrow: true });
          const { right } = root().getBoundingClientRect();
          expect(right, "right edge").toBeLessThanOrEqual(narrowWindow);
          expect(text().scrollWidth, "width of the text").toBeLessThanOrEqual(
            Math.max(text().clientWidth, narrowWindow),
          );
        }
      },
    },
  },
});
