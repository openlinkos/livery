import { type ComponentDefinition, partSelector } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type AnyProps, getPart, mount, settled } from "../mount.ts";
import { recorder, type Scenario } from "../suite.ts";
import type { Check } from "../target.ts";
import { markedBy } from "./moves.ts";

/** The button as the trigger of a menu that is open. */
export const opensMenu: Scenario = {
  around: (trigger, { Menu }) =>
    createElement(Menu, {
      trigger,
      items: [{ id: "restart", label: "Restart" }],
      defaultOpen: true,
    }),
};

/**
 * What every component that is a button has to do: one that takes `disabled`, `busy`, `href` and
 * `onPress` like `Button`. `accessibleName` is the name that `base` gives it.
 */
export function pressChecks(
  definition: ComponentDefinition,
  base: AnyProps,
  accessibleName: string,
): Readonly<Record<string, Omit<Check, "id">>> {
  const { name } = definition;
  const root = () => getPart(definition, "root");
  return {
    semantics: {
      requires: "is a button with a name, and does not send a form",
      async run(target) {
        await mount(target, name, base);
        expect(root()).toHaveRole("button");
        expect(root()).toHaveAccessibleName(accessibleName);
        expect(root().getAttribute("type")).toBe("button");
      },
    },
    press: {
      requires: "is reached with Tab and calls onPress once for Enter, for Space and for a click",
      async run(target) {
        const presses = recorder();
        await mount(target, name, { ...base, onPress: presses.call });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(root());
        await userEvent.keyboard("{Enter}");
        expect(presses.count, "after Enter").toBe(1);
        await userEvent.keyboard(" ");
        expect(presses.count, "after Space").toBe(2);
        await userEvent.click(root());
        expect(presses.count, "after a click").toBe(3);
        expect(
          presses.values.filter((value) => value !== undefined),
          "what it gives",
        ).toEqual([]);
      },
    },
    pressing: {
      requires: "says that it is pressed and where, also when the press was over at once",
      async run(target) {
        await mount(target, name, base);
        const { left, top, width, height } = root().getBoundingClientRect();
        const where = {
          bubbles: true,
          button: 0,
          clientX: left + width / 4,
          clientY: top + height / 2,
        };
        const marked = await markedBy(
          "data-pressing",
          partSelector(definition, "root"),
          ["pointer-x", "pointer-y"],
          () => {
            root().dispatchEvent(new PointerEvent("pointerdown", where));
            root().dispatchEvent(new PointerEvent("pointerup", where));
          },
        );
        expect(marked.length, "data-pressing").toBeGreaterThan(0);
        expect(Number(marked[0]?.["pointer-x"]), "--livery-pointer-x").toBeCloseTo(0.25, 1);
        expect(root().hasAttribute("data-pressing"), "after the press").toBe(false);
      },
    },
    disabled: {
      requires: "when disabled, cannot be focused and ignores presses",
      async run(target) {
        const presses = recorder();
        await mount(target, name, { ...base, disabled: true, onPress: presses.call });
        expect(root()).toBeDisabled();
        root().focus();
        expect(document.activeElement).not.toBe(root());
        await userEvent.click(root(), { force: true });
        expect(presses.count).toBe(0);
      },
    },
    busy: {
      requires: "when it becomes busy, keeps the focus and its name, says so and ignores presses",
      async run(target) {
        const presses = recorder();
        const props = { ...base, onPress: presses.call };
        const { update } = await mount(target, name, props);
        root().focus();
        await update({ ...props, busy: true });
        // A browser takes the focus from a disabled element only when it draws the next frame.
        await settled();
        expect(document.activeElement, "focus").toBe(root());
        expect(root()).toHaveAccessibleName(accessibleName);
        expect(root().getAttribute("aria-busy"), "aria-busy").toBe("true");
        expect(root().getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard(" ");
        await userEvent.click(root(), { force: true });
        expect(presses.count).toBe(0);
      },
    },
    address: {
      requires: "with an address is a link to it, and leads nowhere while disabled or busy",
      async run(target) {
        const href = "#conformance";
        await mount(target, name, { ...base, href });
        expect(root()).toHaveRole("link");
        expect(root()).toHaveAccessibleName(accessibleName);
        expect(root().getAttribute("href")).toBe(href);
        for (const state of ["disabled", "busy"]) {
          await mount(target, name, { ...base, href, [state]: true });
          expect(root(), state).toHaveRole("link");
          expect(root().getAttribute("href"), state).toBeNull();
          expect(root().getAttribute("aria-disabled"), state).toBe("true");
        }
      },
    },
  };
}
