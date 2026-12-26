import { identityGroup, tooltip } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const names = [
  "Ada Lin",
  "Grace Hopper",
  "Linus Park",
  "Mary Ellis",
  "Edsger Vos",
  "Barbara Stone",
  "Ken Mori",
  "Radia Klein",
  "Tim Okafor",
  "Hedy Marsh",
  "Alan Reyes",
  "Joan Weber",
];
const people = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: String(index),
    label: names[index] ?? `Person ${index}`,
  }));

const base = { items: people(2) };
const root = () => getPart(identityGroup, "root");
const shown = () => findParts(identityGroup, "entry").length;
const rest = () => findParts(identityGroup, "rest")[0]?.textContent;
const tip = () => findParts(tooltip, "root")[0]?.textContent;

export const identityGroupSuite = defineSuite(identityGroup, {
  base,
  reach: {
    rest: { props: { count: 9 } },
    empty: { props: { items: [] } },
  },
  checks: {
    amount: {
      requires: "shows five at most, and of more the first four and how many are left",
      async run(target) {
        for (const [entries, count, marks, left] of [
          [1, undefined, 1, undefined],
          [5, undefined, 5, undefined],
          [6, undefined, 4, "+2"],
          [2, 9, 2, "+7"],
          [5, 1200, 4, "+1,196"],
          // A count that is out of date does not hide anybody.
          [3, 2, 3, undefined],
        ] as const) {
          await mount(target, "IdentityGroup", { items: people(entries), count });
          const what = `${entries} entries, count ${count}`;
          expect(shown(), `marks with ${what}`).toBe(marks);
          expect(rest(), `rest with ${what}`).toBe(left);
        }
      },
    },
    spoken: {
      requires: "is one picture whose name has all the names, up to ten, and how many more",
      async run(target) {
        await mount(target, "IdentityGroup", base);
        expect(root()).toHaveRole("img");
        expect(root()).toHaveAccessibleName("Ada Lin and Grace Hopper");
        await mount(target, "IdentityGroup", {
          items: people(12),
          count: 40,
          label: "People with access",
        });
        expect(root()).toHaveAccessibleName(/^People with access: Ada Lin, .*Hedy Marsh, and 30/);
        expect(root()).not.toHaveAccessibleName(/Alan Reyes/);
      },
    },
    names: {
      requires:
        "is one stop for Tab, shows the names there and under the pointer, and hides them on Escape",
      async run(target) {
        await mount(target, "IdentityGroup", { items: people(7) });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(root());
        await poll(tip, { message: "with the focus" }).toContain("Ken Mori");
        await userEvent.keyboard("{Escape}");
        await poll(tip, { message: "after Escape" }).toBe(undefined);
        // The pointer may have been there before the group was.
        await userEvent.unhover(root());
        await userEvent.hover(root());
        await poll(tip, { message: "under the pointer" }).toContain("Ada Lin");
        await userEvent.tab();
        expect(root().contains(document.activeElement), "focus after Tab again").toBe(false);
      },
    },
    nobody: {
      requires: "says in words that there is nobody, and is no stop for Tab then",
      async run(target) {
        await mount(target, "IdentityGroup", { items: [] });
        expect(root().textContent.trim(), "words").not.toBe("");
        expect(root().tabIndex, "stop for Tab").toBe(-1);
      },
    },
  },
});
