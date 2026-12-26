import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws } from "../shared/controls.tsx";
import { emptiedFlaws } from "../shared/emptied.tsx";
import { composingFlaws } from "../shared/input-method.tsx";

type Items = readonly Readonly<Record<string, unknown>>[];
type Give = (value: unknown) => void;

const part = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-livery="combobox.${name}"]`),
];
const change = (extra: Readonly<Record<string, unknown>>) =>
  withProps("Combobox", ({ items }) => ({
    items: (items as Items).map((item) => ({ ...item, ...extra })),
  }));
/** Keys that do nothing in the control. */
const deaf = (...keys: string[]) =>
  meddled("Combobox", (control) => {
    control.parentElement?.addEventListener(
      "keydown",
      (event) => {
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true },
    );
  });

noticesFlaws(suites.combobox, {
  ...controlFlaws("Combobox"),
  opening: {
    "an arrow key does nothing": {
      component: deaf("ArrowUp"),
      because: 'options after "{ArrowUp}"',
    },
    "Escape clears it": {
      component: withProps("Combobox", ({ onValueChange }) => ({
        onValueChange: undefined,
        ref: (control: HTMLElement | null) =>
          control?.addEventListener("keydown", ({ key }) => {
            if (key === "Escape") (onValueChange as Give)(null);
          }),
      })),
      because: "times that a value was given",
    },
  },
  searching: {
    "it searches the labels only": {
      component: change({ description: undefined, keywords: undefined }),
      because: "in the description",
    },
    "it does not search": {
      component: withProps("Combobox", () => ({ onSearchCommit: () => undefined })),
      because: "without the accent",
    },
    "it does not say that nothing fits": {
      component: spoiled("Combobox", () => {
        for (const { style } of part("empty")) style.display = "none";
        for (const one of part("empty")) if (one.textContent) one.textContent = "";
      }),
      because: "when nothing fits",
    },
  },
  picking: {
    "it gives the label": {
      component: withProps("Combobox", ({ onValueChange, items }) => ({
        onValueChange: (id: unknown) =>
          (onValueChange as Give)((items as Items).find((item) => item.id === id)?.label),
      })),
      because: "after Enter",
    },
    "nothing says which is highlighted": {
      component: spoiled("Combobox", (control) => control.removeAttribute("aria-activedescendant")),
      because: "to be",
    },
    "it gives twice": {
      component: withProps("Combobox", ({ onValueChange }) => ({
        onValueChange: (id: unknown) => {
          (onValueChange as Give)(id);
          (onValueChange as Give)(id);
        },
      })),
      because: "after Enter",
    },
  },
  composing: composingFlaws("Combobox", () => part("option")[0]?.click()),
  clearing: {
    "there is no button": {
      component: spoiled("Combobox", () => {
        for (const clear of part("clear")) clear.querySelector("button")?.remove();
      }),
      because: "no button",
    },
    "it stays when read-only": {
      component: withProps("Combobox", () => ({ readOnly: false })),
      because: "a button when read-only",
    },
    "it can always be cleared": {
      component: withProps("Combobox", () => ({ clearable: true })),
      because: "a button without `clearable`",
    },
    "it gives an empty text": {
      component: withProps("Combobox", ({ onValueChange }) => ({
        onValueChange: (id: unknown) => (onValueChange as Give)(id ?? ""),
      })),
      because: "after the button",
    },
  },
  emptied: emptiedFlaws("Combobox"),
  several: {
    "Backspace does nothing": { component: deaf("Backspace"), because: "after Backspace" },
    "the buttons do not say which": {
      component: spoiled("Combobox", () => {
        for (const one of part("picked"))
          one.querySelector("button")?.setAttribute("aria-label", "Remove");
      }),
      because: "the button",
    },
    "the arrow keys do not reach them": {
      component: deaf("ArrowLeft"),
      because: "focus after the arrow key",
    },
  },
  loading: {
    "it searches by itself": {
      component: withProps("Combobox", () => ({ onSearchCommit: undefined })),
      because: "what was typed",
    },
    "it does not say that it is loading": {
      component: withProps("Combobox", () => ({ busy: false })),
      because: "while loading",
    },
  },
  many: {
    "it does not say that there are more": {
      component: spoiled("Combobox", () => {
        for (const rest of part("rest")) if (rest.textContent) rest.textContent = "";
      }),
      because: "what it says",
    },
    "the rest is cut off": {
      component: withProps("Combobox", ({ items }) => ({ items: (items as Items).slice(0, 100) })),
      because: "what it says",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("Combobox", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after picking",
    },
    "it hides a value it does not know": {
      component: withProps("Combobox", ({ value }) => ({ value: value === "gone" ? null : value })),
      because: "not in the list",
    },
  },
  options: {
    "the description is only shown": {
      component: spoiled("Combobox", () => {
        for (const option of part("option")) {
          if (option.ariaLabel) continue;
          option.setAttribute("aria-label", option.children[1]?.textContent ?? "");
        }
      }),
      because: "accessible name",
    },
    "there are no groups": { component: change({ group: undefined }), because: "is in none" },
  },
  "disabled-option": {
    "it can be picked": { component: change({ disabled: false }), because: "aria-disabled" },
  },
  unavailable: {
    "it can be used when disabled": {
      component: withProps("Combobox", () => ({ disabled: false })),
      because: "disabled",
    },
    "it opens when read-only": {
      component: withProps("Combobox", () => ({ readOnly: false })),
      because: "options when read-only",
    },
  },
});
