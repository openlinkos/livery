import { copyButton } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { withClipboard } from "../shared/clipboard.ts";
import { markedBy } from "../shared/moves.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { text: "lvy_4f7c2a", label: "Copy the token" };

const root = () => getPart(copyButton, "root");
const button = () => {
  const found = root().querySelector("button");
  if (!found) throw new Error("there is no button");
  return found;
};
/** What a screen reader is told when it appears. */
const announced = () => root().querySelector('[role="status"]')?.textContent?.trim();

export const copyButtonSuite = defineSuite(copyButton, {
  base,
  reach: {
    problem: {
      act: () =>
        withClipboard(
          async () => {
            await userEvent.click(button());
            await poll(() => findParts(copyButton, "problem").length).toBe(1);
          },
          { refuses: true },
        ),
    },
    busy: {
      props: { text: () => new Promise<string>(() => {}) },
      act: async () => {
        await userEvent.click(button());
        await poll(() => root().hasAttribute("data-busy")).toBe(true);
      },
    },
    copied: {
      act: () =>
        withClipboard(async () => {
          await userEvent.click(button());
          await poll(() => root().hasAttribute("data-copied")).toBe(true);
        }),
    },
  },
  checks: {
    semantics: {
      requires: "is a button named by its label, quiet or not, that does not send a form",
      async run(target) {
        for (const emphasis of ["quiet", "normal"]) {
          await mount(target, "CopyButton", { ...base, emphasis });
          expect(button()).toHaveAccessibleName("Copy the token");
          expect(button().type).toBe("button");
        }
      },
    },
    copies: {
      requires: "copies exactly the text for Enter, for Space and for a click, and keeps the focus",
      async run(target) {
        const text = "  two lines\nwith spaces 数据库 ";
        await withClipboard(async (written) => {
          await mount(target, "CopyButton", { ...base, text });
          await userEvent.tab();
          await userEvent.keyboard("{Enter}");
          await poll(() => written, { message: "after Enter" }).toEqual([text]);
          await userEvent.keyboard(" ");
          await poll(() => written, { message: "after Space" }).toEqual([text, text]);
          await userEvent.click(button());
          await poll(() => written.length, { message: "after a click" }).toBe(3);
          expect(document.activeElement, "focus").toBe(button());
        });
      },
    },
    answer: {
      requires: "says that it copied, once, politely, and takes that back after a while",
      async run(target) {
        await withClipboard(async () => {
          await mount(target, "CopyButton", base);
          expect(announced(), "before").toBe("");
          await userEvent.click(button());
          await poll(announced, { message: "after" }).not.toBe("");
          expect(root().hasAttribute("data-copied"), "copied").toBe(true);
          expect(button(), "the name stays").toHaveAccessibleName("Copy the token");
          await poll(() => root().hasAttribute("data-copied"), {
            turns: 80,
            message: "later",
          }).toBe(false);
          expect(announced(), "later").toBe("");
        });
      },
    },
    outcome: {
      requires: "says for a moment on its button how it ended",
      async run(target) {
        await withClipboard(async () => {
          await mount(target, "CopyButton", base);
          const marked = await markedBy("data-outcome", "button", [], async () => {
            await userEvent.click(button());
            await poll(() => root().hasAttribute("data-copied")).toBe(true);
          });
          expect(new Set(marked.map(({ sign }) => sign)), "data-outcome").toEqual(
            new Set(["success"]),
          );
        });
      },
    },
    fetched: {
      requires: "asks for a text that is fetched only when it is pressed, once, and copies it",
      async run(target) {
        let asked = 0;
        let answer = (_: string) => {};
        const text = () => {
          asked += 1;
          return new Promise<string>((resolve) => {
            answer = resolve;
          });
        };
        await withClipboard(async (written) => {
          await mount(target, "CopyButton", { ...base, text });
          expect(asked, "times asked before a press").toBe(0);
          await userEvent.click(button());
          await userEvent.click(button(), { force: true });
          expect(asked, "times asked").toBe(1);
          expect(root().hasAttribute("data-copied"), "copied before it is there").toBe(false);
          answer("secret");
          await poll(() => written).toEqual(["secret"]);
          await poll(() => root().hasAttribute("data-copied")).toBe(true);
        });
      },
    },
    failure: {
      requires: "shows and says so when the text was not copied, whether refused or not fetched",
      async run(target) {
        const noText = () => Promise.reject(new Error("no permission"));
        for (const [text, refuses] of [
          [base.text, true],
          [noText, false],
        ]) {
          await withClipboard(
            async (written) => {
              await mount(target, "CopyButton", { ...base, text });
              await userEvent.click(button());
              const problem = () => findParts(copyButton, "problem")[0]?.textContent;
              await poll(problem, { message: "what is shown" }).toBeTruthy();
              expect(announced(), "what is said").toContain(problem());
              expect(root().hasAttribute("data-copied"), "copied").toBe(false);
              expect(written).toEqual([]);
            },
            { refuses: Boolean(refuses) },
          );
        }
      },
    },
    plain: {
      requires: "copies on a page without encryption as well, where browsers have no clipboard",
      async run(target) {
        await withClipboard(async (written) => {
          Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
          await mount(target, "CopyButton", base);
          await userEvent.click(button());
          await poll(() => written).toEqual([base.text]);
          await poll(() => root().hasAttribute("data-copied")).toBe(true);
          expect(document.activeElement, "focus").toBe(button());
        });
      },
    },
    nothing: {
      requires: "cannot be pressed when there is nothing to copy",
      async run(target) {
        await mount(target, "CopyButton", { ...base, text: "" });
        expect(button()).toBeDisabled();
      },
    },
  },
});
