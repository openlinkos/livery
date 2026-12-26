import { tag } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type Around, findParts, getPart, mount } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { label: "production" };

/** The buttons of all tags on the page, by the label of their tag. */
const buttons = () =>
  new Map(
    findParts(tag, "root").map((root) => [
      root.querySelector('[data-livery="tag.label"]')?.textContent,
      root.querySelector<HTMLElement>("button"),
    ]),
  );

export const tagSuite = defineSuite(tag, {
  base,
  checks: {
    remove: {
      requires:
        "has a button named after it when it can be taken off, which calls onRemove once for Enter, for Space and for a click",
      async run(target) {
        await mount(target, "Tag", base);
        expect(buttons().get("production"), "button without onRemove").toBeNull();
        const removed = recorder();
        await mount(target, "Tag", { ...base, onRemove: removed.call });
        const button = buttons().get("production");
        if (!button) throw new Error("there is no button to take it off");
        expect(button).toHaveAccessibleName(/.+production|production.+/);
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(button);
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard(" ");
        await userEvent.click(button);
        expect(removed.count, "after Enter, Space and a click").toBe(3);
        expect(
          removed.values.filter((value) => value !== undefined),
          "what it gives",
        ).toEqual([]);
        expect(findParts(tag, "root"), "tags, which the project takes out").toHaveLength(1);
      },
    },
    next: {
      requires:
        "when it is taken off, moves the focus to the button of the next tag, or of the one before when it was the last",
      async run(target) {
        for (const [removed, next] of [
          ["b", "c"],
          ["c", "b"],
        ]) {
          // A list, because tags usually stand in one, each in an element of its own.
          let there = ["a", "b", "c"];
          const around: Around = (_, { Tag }) =>
            createElement(
              "ul",
              {},
              there.map((label) =>
                createElement(
                  "li",
                  { key: label },
                  createElement(Tag, {
                    label,
                    onRemove: () => {
                      there = there.filter((other) => other !== label);
                    },
                  }),
                ),
              ),
            );
          const { update } = await mount(target, "Tag", base, { around });
          buttons().get(removed)?.focus();
          await userEvent.keyboard("{Enter}");
          await update(base);
          expect([...buttons().keys()], "tags that are left").toEqual(there);
          await poll(() => document.activeElement, {
            message: `focus after taking off "${removed}"`,
          }).toBe(buttons().get(next));
        }
      },
    },
    text: {
      requires: "reads its label and nothing else when it cannot be taken off",
      async run(target) {
        await mount(target, "Tag", base);
        expect(getPart(tag, "root").textContent).toBe("production");
      },
    },
  },
});
