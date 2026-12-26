import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws } from "../shared/controls.tsx";

type Items = readonly Readonly<Record<string, unknown>>[];

/** Something done to the list, as soon as it is there and whenever it changes. */
const inList = (spoil: (list: HTMLElement) => void) =>
  spoiled("Select", () => {
    const list = document.querySelector<HTMLElement>('[data-livery="select.popup"]');
    if (list) spoil(list);
  });

noticesFlaws(suites.select, {
  ...controlFlaws("Select"),
  "a steady width": {
    "it is as wide as what is picked": {
      component: spoiled("Select", (root) => {
        for (const value of root.querySelectorAll("[data-livery-widest]")) {
          value.removeAttribute("data-livery-widest");
        }
      }),
      because: "widths: ",
    },
  },
  opening: {
    "Space does nothing": {
      component: meddled("Select", (root) => {
        root.onkeydown = (event) => {
          if (event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
        };
      }),
      because: 'options after " "',
    },
    "the focus is lost": {
      component: meddled("Select", (root) => {
        root.addEventListener("focus", () => root.ariaExpanded === "false" && root.blur());
      }),
      because: "focus after",
    },
  },
  picking: {
    "it gives the label": {
      component: withProps("Select", ({ onValueChange, items }) => ({
        onValueChange: (id: string) =>
          (onValueChange as (value: unknown) => void)(
            (items as Items).find((item) => item.id === id)?.label,
          ),
      })),
      because: "after End and Enter",
    },
    "a press does nothing": {
      component: inList((list) => {
        // The keyboard makes clicks too, but without a pointer.
        list.onclick = (event) => event.detail > 0 && event.stopPropagation();
      }),
      because: "after a press",
    },
  },
  letters: {
    "letters do nothing": {
      component: inList((list) => {
        for (const option of list.querySelectorAll("div")) {
          option.onkeydown = (event) => event.stopPropagation();
        }
        list.onkeydown = (event) => event.stopPropagation();
      }),
      because: "Australia",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("Select", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after picking",
    },
    "it hides a value it does not know": {
      component: withProps("Select", ({ value }) => ({ value: value === "gone" ? null : value })),
      because: "not in the list",
    },
  },
  options: {
    "the description is only shown": {
      component: inList((list) => {
        for (const option of list.querySelectorAll('[role="option"]')) {
          option.setAttribute("aria-label", option.children[1]?.textContent ?? "");
        }
      }),
      because: "accessible name",
    },
    "the groups have no names": {
      component: inList((list) => {
        for (const group of list.querySelectorAll('[role="group"]')) {
          group.removeAttribute("aria-labelledby");
        }
      }),
      because: "its group",
    },
    "every option is a group of its own": {
      component: withProps("Select", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, group: undefined })),
      })),
      because: "is in none",
    },
  },
  "disabled-option": {
    "it can be picked": {
      component: withProps("Select", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, disabled: false })),
      })),
      because: "aria-disabled",
    },
  },
  unavailable: {
    "it can be used when disabled": {
      component: withProps("Select", () => ({ disabled: false })),
      because: "disabled",
    },
    "it opens when read-only": {
      component: withProps("Select", () => ({ readOnly: false })),
      because: "options when read-only",
    },
  },
  nothing: {
    "it does not say that it is loading": {
      component: withProps("Select", () => ({ busy: false })),
      because: "while loading",
    },
    "the list is just empty": {
      component: inList((list) => {
        const nothing = list.querySelector('[data-livery="select.empty"]');
        if (nothing?.textContent) nothing.textContent = "";
      }),
      because: "not to be",
    },
  },
});
