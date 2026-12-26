import type { Implementation } from "@openlinkos/livery-spec";
import { confirmDialog, type DrawerProps, drawer } from "@openlinkos/livery-spec";
import { createElement, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import {
  buttonNamed,
  changedCheck,
  closed,
  dialogChecks,
  distanceCheck,
  element,
  enteredCheck,
  eventually,
  hasFocus,
  opened,
  opener,
  scrollingCheck,
  submitCheck,
  tall,
} from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const base: DrawerProps = {
  title: "api-gateway",
  children: "Up for 41 days.",
  defaultOpen: true,
};

/** A list with two entries, beside which the drawer stands. */
const beside = (tested: ReactElement, components: Implementation) =>
  createElement("div", null, opener(components, "First"), opener(components, "Second"), tested);

export const drawerSuite = defineSuite(drawer, {
  base,
  reach: {
    overflowing: { props: { children: tall() } },
  },
  checks: {
    ...dialogChecks(drawer, { base, role: "dialog", title: base.title }),
    changed: changedCheck(drawer, { base, question: confirmDialog }),
    entered: enteredCheck(drawer, { base, question: confirmDialog }),
    submit: submitCheck(drawer, base),
    scrolling: scrollingCheck(drawer, base),
    distance: distanceCheck(drawer, base),
    beside: {
      requires: "leaves the page beside it in use: it can be read, pressed and focused",
      async run(target) {
        await mount(target, "Drawer", base, { around: beside });
        const root = await opened(drawer);
        const first = buttonNamed("First");
        const hidden = first.closest('[aria-hidden="true"], [inert]') !== null;
        expect(hidden || root.getAttribute("aria-modal") === "true", "the page is hidden").toBe(
          false,
        );
        await userEvent.click(first);
        await settled();
        expect(findParts(drawer, "root").length, "open after a press beside it").toBe(1);
        await eventually(() => document.activeElement, "focus beside it").toBe(first);
      },
    },
    follow: {
      requires: "when it shows another thing, announces its title and leaves the focus where it is",
      async run(target) {
        const { update } = await mount(target, "Drawer", base, { around: beside });
        await opened(drawer);
        const second = buttonNamed("Second");
        await userEvent.click(second);
        await update({ ...base, title: "db-primary", children: "Up for 3 days." });
        await settled();
        const title = getPart(drawer, "title");
        expect(title.textContent, "the title").toBe("db-primary");
        expect(title.closest("[aria-live=polite]"), "the title is announced").not.toBeNull();
        expect(document.activeElement, "focus").toBe(second);
      },
    },
    back: {
      requires: "gives the focus back to where the person was last, not to what opened it",
      async run(target) {
        const trigger = opener(target.components);
        const props = { ...base, defaultOpen: false, trigger };
        await mount(target, "Drawer", props, { around: beside });
        await userEvent.click(buttonNamed("Open it"));
        const root = await opened(drawer);
        await userEvent.click(buttonNamed("Second"));
        const [inside] = root.querySelectorAll("button");
        inside?.focus();
        await userEvent.keyboard("{Escape}");
        await closed(drawer);
        await eventually(() => document.activeElement, "focus after it closed").toBe(
          buttonNamed("Second"),
        );
      },
    },
    "escape-elsewhere": {
      requires: "stays when Escape closes a question that was opened beside it",
      async run(target) {
        const around = (tested: ReactElement, components: Implementation) =>
          createElement(
            "div",
            null,
            element(components.ConfirmDialog, {
              title: "Delete db-primary?",
              description: "Its records are gone for good.",
              action: "Delete machine",
              trigger: opener(components, "First"),
              onConfirm: () => {},
            }),
            tested,
          );
        await mount(target, "Drawer", base, { around });
        await opened(drawer);
        await userEvent.click(buttonNamed("First"));
        await opened(confirmDialog);
        await userEvent.keyboard("{Escape}");
        await closed(confirmDialog);
        expect(findParts(drawer, "root").length, "still open").toBe(1);
      },
    },
    narrow: {
      requires: "in a narrow window fills it and keeps the page behind it out of reach",
      async run(target) {
        await mount(target, "Drawer", base, { around: beside, narrow: true });
        const root = await opened(drawer);
        const { width, height } = root.getBoundingClientRect();
        expect([width, height], "its size").toEqual([window.innerWidth, window.innerHeight]);
        const hidden = buttonNamed("First").closest('[aria-hidden="true"], [inert]') !== null;
        expect(hidden || root.getAttribute("aria-modal") === "true", "the page is hidden").toBe(
          true,
        );
        for (let step = 0; step < 3; step++) await userEvent.tab();
        expect(hasFocus(root), "focus inside").toBe(true);
      },
    },
    told: {
      requires: "calls onOpenChange once when the button in it closes it",
      async run(target) {
        const changes = recorder<boolean>();
        await mount(target, "Drawer", { ...base, onOpenChange: changes.call });
        await opened(drawer);
        const button = getPart(drawer, "close").querySelector("button") as HTMLElement;
        expect(button, "the button").toHaveAccessibleName();
        await userEvent.click(button);
        await closed(drawer);
        expect(changes.values, "what onOpenChange gave").toEqual([false]);
      },
    },
  },
});
