import { iconButton, tooltip } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { opensMenu, pressChecks } from "../shared/press.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { icon: "edit", label: "Edit api-gateway" } as const;

export const iconButtonSuite = defineSuite(iconButton, {
  base,
  reach: { open: opensMenu, count: { props: { count: 3 } } },
  checks: {
    tip: {
      requires: "shows its label when it gets the focus, and hides it with Escape",
      async run(target) {
        await mount(target, "IconButton", base);
        await userEvent.tab();
        await poll(() => findParts(tooltip, "root").length).toBe(1);
        expect(getPart(tooltip, "root").textContent).toBe(base.label);
        await userEvent.keyboard("{Escape}");
        await poll(() => findParts(tooltip, "root").length).toBe(0);
      },
    },
    ...pressChecks(iconButton, base, "Edit api-gateway"),
    toggle: {
      requires: "says whether it is on when it turns something on and off, and nothing otherwise",
      async run(target) {
        for (const [toggle, pressed] of [
          [undefined, null],
          ["on", "true"],
          ["off", "false"],
        ]) {
          await mount(target, "IconButton", { ...base, toggle });
          const found = getPart(iconButton, "root").getAttribute("aria-pressed");
          expect(found, `aria-pressed with toggle=${toggle}`).toBe(pressed);
        }
      },
    },
    count: {
      requires: "says how many wait behind it, to the eye and in its name, and nothing for 0",
      async run(target) {
        for (const [count, shown, name] of [
          [0, undefined, base.label],
          [3, "3", `${base.label}: 3`],
          [1284, "99+", `${base.label}: 1,284`],
        ] as const) {
          await mount(target, "IconButton", { ...base, count });
          expect(findParts(iconButton, "count")[0]?.textContent, `shown for ${count}`).toBe(shown);
          expect(getPart(iconButton, "root"), `name for ${count}`).toHaveAccessibleName(name);
        }
      },
    },
  },
});
