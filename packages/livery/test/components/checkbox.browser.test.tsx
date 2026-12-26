import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws } from "../shared/controls.tsx";

type Items = readonly Readonly<Record<string, unknown>>[];
type Give = (value: unknown) => void;

const rootOf = (box: HTMLElement) => box.closest('[data-livery="checkbox"]');

noticesFlaws(suites.checkbox, {
  ...controlFlaws("Checkbox", rootOf),
  one: {
    "it has no name": {
      component: spoiled("Checkbox", (box) => box.removeAttribute("aria-labelledby")),
      because: "its name",
    },
    "Space does nothing": {
      component: meddled("Checkbox", (box) => {
        box.parentElement?.addEventListener("keyup", (event) => event.stopPropagation());
        box.onkeyup = (event) => event.stopImmediatePropagation();
        box.onkeydown = (event) => event.preventDefault();
      }),
      because: "after Space",
    },
    "the words cannot be pressed": {
      component: meddled("Checkbox", (box) => {
        box.parentElement?.querySelector("label")?.removeAttribute("for");
      }),
      because: "after a press on the label",
    },
    "the description cannot be pressed": {
      component: meddled("Checkbox", (box) => {
        const words = box.parentElement?.querySelector<HTMLElement>(
          '[data-livery="checkbox.description"]',
        );
        if (words) words.style.cssText = "position: relative; z-index: 1";
      }),
      because: "after a press on the description",
    },
    "it gives the opposite": {
      component: withProps("Checkbox", ({ onValueChange }) => ({
        onValueChange: (value: unknown) => (onValueChange as Give)(!value),
      })),
      because: "after Space",
    },
  },
  "one-in-form": {
    "it is sent when it is not ticked": {
      component: withProps("Checkbox", () => ({ defaultValue: true })),
      because: "when not ticked",
    },
  },
  "one-in-field": {
    "the field takes its name away": {
      component: spoiled("Checkbox", (box) => {
        box.setAttribute("aria-labelledby", rootOf(box)?.getAttribute("aria-labelledby") ?? "");
      }),
      because: "its name",
    },
    "nothing has the name of the field": {
      component: spoiled("Checkbox", (box) => rootOf(box)?.removeAttribute("aria-labelledby")),
      because: "the group",
    },
  },
  "label-hidden": {
    "the label is shown": {
      component: withProps("Checkbox", () => ({ labelHidden: false })),
      because: "its width",
    },
    "the label is gone": {
      component: spoiled("Checkbox", (box) => box.removeAttribute("aria-labelledby")),
      because: "accessible name",
    },
  },
  mixed: {
    "it only looks mixed": {
      component: spoiled("Checkbox", (box) => {
        if (box.ariaChecked === "mixed") box.ariaChecked = "false";
      }),
      because: "aria-checked",
    },
  },
  several: {
    "it gives them as they were ticked": {
      component: withProps("Checkbox", ({ onValueChange }) => ({
        onValueChange: (ids: unknown) => (onValueChange as Give)([...(ids as string[])].reverse()),
      })),
      because: "after ticking the first",
    },
    "what is not available can be ticked": {
      component: withProps("Checkbox", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, disabled: false })),
      })),
      because: "aria-disabled",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("Checkbox", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after a press",
    },
  },
  unavailable: {
    "it can be focused when disabled": {
      component: withProps("Checkbox", () => ({ disabled: false })),
      because: "focus when disabled",
    },
    "it can be changed when read-only": {
      component: withProps("Checkbox", () => ({ readOnly: false })),
      because: "after trying to change it",
    },
  },
});
