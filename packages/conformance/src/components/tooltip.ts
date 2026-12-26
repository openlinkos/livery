import type { Implementation } from "@openlinkos/livery-spec";
import { type TooltipProps, tooltip } from "@openlinkos/livery-spec";
import type { ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { buttonNamed, closed, element, eventually, opened } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const base: TooltipProps = {
  children: "p95",
  text: "95 of 100 requests were faster than this.",
};

const inDialog = (tested: ReactElement, { Dialog }: Implementation) =>
  element(Dialog, { title: "A dialog", defaultOpen: true, children: tested });

export const tooltipSuite = defineSuite(tooltip, {
  base,
  reach: {
    root: {
      async act() {
        await userEvent.hover(getPart(tooltip, "target"));
        await opened(tooltip);
      },
    },
    target: {},
  },
  without: {
    target: {
      around: (_, { Tooltip, Button }) =>
        element(Tooltip, { ...base, children: element(Button, { children: "Refresh" }) }),
    },
  },
  checks: {
    words: {
      requires: "makes words that it explains reachable with Tab, and shows the tip there",
      async run(target) {
        await mount(target, "Tooltip", base);
        await userEvent.tab();
        const words = getPart(tooltip, "target");
        expect(document.activeElement, "focus after Tab").toBe(words);
        expect(words.textContent, "the words").toBe(base.children);
        const tip = await opened(tooltip);
        expect(tip, "the tip").toHaveRole("tooltip");
        expect(tip.textContent, "the tip").toBe(base.text);
        await userEvent.keyboard("{Escape}");
        await closed(tooltip);
        expect(document.activeElement, "focus after Escape").toBe(words);
      },
    },
    button: {
      requires: "leaves a button as it is, one stop of Tab that can be pressed, and explains it",
      async run(target) {
        const presses = recorder();
        const children = element(target.components.Button, {
          children: "Reindex",
          onPress: presses.call,
        });
        await mount(target, "Tooltip", { ...base, children });
        expect(findParts(tooltip, "target"), "elements around the button").toEqual([]);
        await userEvent.tab();
        const button = buttonNamed("Reindex");
        expect(document.activeElement, "focus after Tab").toBe(button);
        await opened(tooltip);
        expect(button).toHaveAccessibleDescription(base.text);
        await userEvent.keyboard("{Enter}");
        expect(presses.count, "presses").toBe(1);
        await userEvent.tab();
        await closed(tooltip);
        expect(document.activeElement, "focus after another Tab").not.toBe(button);
      },
    },
    description: {
      requires: "is read with what it explains, also before the tip is there",
      async run(target) {
        const { update } = await mount(target, "Tooltip", base);
        expect(findParts(tooltip, "root"), "the tip").toEqual([]);
        expect(getPart(tooltip, "target")).toHaveAccessibleDescription(base.text);
        await update({ ...base, text: "The slowest are left out." });
        expect(getPart(tooltip, "target"), "after a change").toHaveAccessibleDescription(
          "The slowest are left out.",
        );
      },
    },
    "said-once": {
      requires: "is not read a second time when the button is already called that",
      async run(target) {
        const children = element(target.components.IconButton, {
          icon: "refresh",
          label: base.text,
        });
        await mount(target, "Tooltip", { ...base, children });
        await settled();
        const button = buttonNamed(base.text);
        expect(button.getAttribute("aria-describedby"), "what is read beside the name").toBeNull();
      },
    },
    pointer: {
      requires: "stays while the pointer moves onto the tip, and goes when it leaves both",
      async run(target) {
        await mount(target, "Tooltip", base);
        await userEvent.hover(getPart(tooltip, "target"));
        const tip = await opened(tooltip);
        await userEvent.hover(tip);
        await settled();
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(findParts(tooltip, "root").length, "the tip under the pointer").toBe(1);
        await userEvent.hover(document.body, { position: { x: 900, y: 600 } });
        await closed(tooltip);
      },
    },
    above: {
      requires: "stands above a dialog that it is used in",
      async run(target) {
        await mount(target, "Tooltip", base, { around: inDialog });
        await eventually(() => findParts(tooltip, "target").length, "words").toBe(1);
        await settled();
        await userEvent.hover(getPart(tooltip, "target"));
        const tip = await opened(tooltip);
        const { left, top, width, height } = tip.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        expect(tip.contains(hit), "what is seen in its middle").toBe(true);
      },
    },
  },
});
