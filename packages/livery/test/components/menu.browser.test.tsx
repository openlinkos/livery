import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { beside, noticesFlaws, onceOpen, set, spoiled, withProps } from "../flaws.tsx";

type Entry = Readonly<Record<string, unknown>>;

const named = (name: string) =>
  [...document.querySelectorAll("button")].find((button) => button.textContent === name);

const entries = (root: Element) => [...root.querySelectorAll<HTMLElement>("[role^=menuitem]")];

/** The right menu, with something changed in every entry. */
const withEntries = (change: (entry: Entry) => Entry) =>
  withProps("Menu", ({ items }) => ({
    items: (items as readonly Entry[] | undefined)?.map((entry) => ({
      ...entry,
      ...change(entry),
    })),
  }));

const press = ({ onPress }: Entry) => (onPress as (() => void) | undefined)?.();

noticesFlaws(suites.menu, {
  name: {
    "it has no name": {
      component: spoiled("Menu", (root) => set(root, "aria-labelledby", null)),
      because: "accessible name",
    },
    "its trigger does not say so": {
      component: beside("Menu", () => {
        named("Open it")?.setAttribute("aria-haspopup", "dialog");
        return undefined;
      }),
      because: "aria-haspopup",
    },
  },
  keyboard: {
    "it does not start at the first entry": {
      component: onceOpen("Menu", (root) => {
        root.addEventListener("focusin", () => root.focus());
      }),
      because: "focus",
    },
    "first letters do nothing": {
      component: onceOpen("Menu", (root) => {
        root.addEventListener("keydown", (event) => {
          if (event.key.length === 1) event.stopPropagation();
        });
      }),
      because: "the entry reached with ren",
    },
    "it says it twice": {
      component: withProps("Menu", ({ onOpenChange }) => ({
        onOpenChange: (open: boolean) => {
          (onOpenChange as (open: boolean) => void)(open);
          (onOpenChange as (open: boolean) => void)(open);
        },
      })),
      because: "what onOpenChange gave",
    },
  },
  press: {
    "a press counts twice": {
      component: withEntries((entry) => ({
        onPress: () => {
          press(entry);
          press(entry);
        },
      })),
      because: "what onPress gave after Enter",
    },
    "it stays open": {
      component: withEntries(() => ({ toggle: "on" })),
      because: "parts that are open",
    },
  },
  toggle: {
    "it does not say whether it is on": {
      component: withEntries(() => ({ toggle: undefined })),
      because: "role",
    },
    "it closes": {
      component: onceOpen("Menu", (root) => {
        root.addEventListener("click", ({ target }) => {
          target?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        });
      }),
      because: "open after it was pressed",
    },
    "it is always off": {
      component: withEntries(() => ({ toggle: "off" })),
      because: "aria-checked, on",
    },
  },
  disabled: {
    "it can be pressed": {
      component: withEntries((entry) => ({ disabled: false, onPress: () => press(entry) })),
      because: "aria-disabled",
    },
    "it is left out": {
      component: withProps("Menu", ({ items }) => ({
        items: (items as readonly Entry[]).filter(({ disabled }) => !disabled),
      })),
      because: "the entry reached",
    },
    "nobody hears why": {
      component: withEntries(() => ({ description: undefined })),
      because: "accessible description",
    },
  },
  address: {
    "it is no link": {
      component: withEntries(() => ({ href: undefined })),
      because: "the element",
    },
    "it leads nowhere": {
      component: withEntries(() => ({ href: "#" })),
      because: "its address",
    },
  },
  words: {
    "the description is part of the name": {
      component: spoiled("Menu", (root) => {
        for (const entry of entries(root)) set(entry, "aria-label", entry.textContent);
        for (const entry of entries(root)) set(entry, "aria-labelledby", null);
      }),
      because: "accessible name",
    },
    "nobody hears the keys": {
      component: withEntries(() => ({ shortcut: undefined })),
      because: "the keys",
    },
  },
  groups: {
    "they are not put together": {
      component: withEntries(() => ({ group: undefined })),
      because: "entries in each group",
    },
    "the headings are only seen": {
      component: spoiled("Menu", (root) =>
        set(root.querySelector("[role=group]"), "aria-labelledby", null),
      ),
      because: "the first group",
    },
  },
  empty: {
    "it is an empty box": {
      component: spoiled("Menu", (root) => {
        const empty = root.querySelector('[data-livery="menu.empty"]');
        if (empty?.textContent) empty.textContent = "";
      }),
      because: "the words",
    },
  },
  page: {
    "the page is out of reach": {
      component: beside("Menu", () => {
        const next = named("Next");
        if (next) next.inert = true;
        return undefined;
      }),
      because: "the page is hidden",
    },
    "it stays": {
      component: withProps("Menu", () => ({ open: true })),
      because: "parts that are open",
    },
  },
  dialog: {
    "it is under the dialog": {
      component: onceOpen("Menu", (root) => {
        const place = root.parentElement;
        if (place) place.style.zIndex = "auto";
      }),
      because: "what is seen in its middle",
    },
  },
  question: {
    "the focus is lost": {
      component: beside("Menu", () => {
        const leave = ({ target }: FocusEvent) => {
          const asked = document.querySelector("[role=alertdialog]") !== null;
          const button = named("Open it");
          if (asked && button) button.dataset.asked = "";
          if (!asked && target === button && button?.dataset.asked === "") button.blur();
        };
        addEventListener("focusin", leave);
        return () => removeEventListener("focusin", leave);
      }),
      because: "focus after the question",
    },
  },
});
