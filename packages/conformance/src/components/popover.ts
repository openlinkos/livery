import type { Implementation } from "@openlinkos/livery-spec";
import { type PopoverProps, popover, textInput } from "@openlinkos/livery-spec";
import { createElement, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import {
  buttonNamed,
  closed,
  distanceCheck,
  element,
  eventually,
  hasFocus,
  labelled,
  opened,
  opener,
} from "../shared/overlays.ts";
import { baseProps, defineSuite, recorder } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";

const words = "Up for 41 days.";

const inDialog = (tested: ReactElement, { Dialog }: Implementation) =>
  element(Dialog, { title: "A dialog", defaultOpen: true, children: tested });

const withNeighbour = (tested: ReactElement, components: Implementation) =>
  createElement("div", null, tested, opener(components, "Next"));

const base = (components: Implementation): PopoverProps => ({
  trigger: opener(components),
  children: words,
  defaultOpen: true,
});

export const popoverSuite = defineSuite(popover, {
  base,
  checks: {
    distance: distanceCheck(popover, base),
    name: {
      requires: "is a dialog named by its title, or by its trigger when it has none",
      async run(target) {
        await mount(target, "Popover", props(target));
        const root = await opened(popover);
        expect(root).toHaveRole("dialog");
        await eventually(() => root.getAttribute("aria-labelledby"), "named").not.toBeNull();
        expect(root, "without a title").toHaveAccessibleName("Open it");
        await mount(target, "Popover", { ...props(target), title: "Filters" });
        expect(await opened(popover), "with a title").toHaveAccessibleName("Filters");
      },
    },
    trigger: {
      requires: "is opened and closed by its trigger, which says whether it is open",
      async run(target) {
        const changes = recorder<boolean>();
        await mount(target, "Popover", {
          ...props(target),
          defaultOpen: false,
          onOpenChange: changes.call,
        });
        const trigger = buttonNamed("Open it");
        expect(findParts(popover, "root"), "closed at the start").toEqual([]);
        expect(trigger.getAttribute("aria-expanded"), "aria-expanded, closed").toBe("false");
        await userEvent.click(trigger);
        const root = await opened(popover);
        expect(trigger.getAttribute("aria-expanded"), "aria-expanded, open").toBe("true");
        await eventually(() => hasFocus(root), "focus inside").toBe(true);
        await userEvent.click(trigger);
        await closed(popover);
        expect(changes.values, "what onOpenChange gave").toEqual([true, false]);
      },
    },
    escape: {
      requires: "is closed by Escape, which gives the focus back to the trigger",
      async run(target) {
        const { children: _, ...rest } = props(target);
        const children = labelled(target.components, "Name");
        await mount(target, "Popover", { ...rest, children, defaultOpen: false });
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        await opened(popover);
        await eventually(() => document.activeElement, "focus in the first field").toBe(
          getPart(textInput, "control"),
        );
        await userEvent.keyboard("{Escape}");
        await closed(popover);
        await eventually(() => document.activeElement, "focus after it closed").toBe(
          buttonNamed("Open it"),
        );
      },
    },
    leaving: {
      requires: "is closed by a press beside it, and when Tab leaves it for the page",
      async run(target) {
        await mount(target, "Popover", props(target), { around: withNeighbour });
        await opened(popover);
        await userEvent.click(document.body, { position: { x: 900, y: 600 } });
        await closed(popover);

        const children = opener(target.components, "Inside");
        await mount(
          target,
          "Popover",
          { ...props(target), children, defaultOpen: false },
          { around: withNeighbour },
        );
        await userEvent.click(buttonNamed("Open it"));
        await opened(popover);
        buttonNamed("Inside").focus();
        await userEvent.tab();
        await closed(popover);
        await eventually(() => document.activeElement, "focus after Tab").toBe(buttonNamed("Next"));
      },
    },
    page: {
      requires: "leaves the page beside it in use",
      async run(target) {
        const presses = recorder();
        const around = (tested: ReactElement, { Button }: Implementation) =>
          createElement(
            "div",
            null,
            tested,
            element(Button, { children: "Next", onPress: presses.call }),
          );
        await mount(target, "Popover", props(target), { around });
        await opened(popover);
        const next = buttonNamed("Next");
        const hidden = next.closest('[aria-hidden="true"], [inert]') !== null;
        expect(hidden, "the page is hidden").toBe(false);
        await userEvent.click(next);
        expect(presses.count, "presses that reach the page").toBe(1);
      },
    },
    controlled: {
      requires: "with `open`, is open when the project says so and not otherwise",
      async run(target) {
        const changes = recorder<boolean>();
        const wanted = (open: boolean) => ({
          ...props(target),
          open,
          onOpenChange: changes.call,
        });
        const { update } = await mount(target, "Popover", wanted(true));
        await opened(popover);
        await userEvent.keyboard("{Escape}");
        await settled();
        expect(changes.values, "asked with Escape").toEqual([false]);
        expect(findParts(popover, "root").length, "still open").toBe(1);
        await update(wanted(false));
        await closed(popover);
      },
    },
    above: {
      requires: "stands above a dialog that it is opened in, and closes before it does",
      async run(target) {
        const { children, ...rest } = props(target);
        await mount(
          target,
          "Popover",
          { ...rest, children, defaultOpen: false },
          { around: inDialog },
        );
        await userEvent.click(buttonNamed("Open it"));
        await opened(popover);
        const root = getPart(popover, "root");
        const { left, top, width, height } = root.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        expect(root.contains(hit), "what is seen in its middle").toBe(true);
        await userEvent.keyboard("{Escape}");
        await closed(popover);
        expect(document.querySelectorAll('[role="dialog"]').length, "the dialog").toBe(1);
      },
    },
  },
});

function props(target: ConformanceTarget) {
  return baseProps(popoverSuite, target);
}
