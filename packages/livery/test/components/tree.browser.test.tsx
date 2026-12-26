import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import type { ReactNode } from "react";
import { meddled, noticesFlaws, onceOpen, spoiled, withProps } from "../flaws.tsx";

type Entries = readonly Readonly<Record<string, unknown>>[];

const entries = (root: Element) => root.querySelectorAll<HTMLElement>('[data-livery="tree.entry"]');

/** The right tree, in which a key never arrives. */
const without = (...keys: string[]) =>
  meddled("Tree", (root) => {
    const stop = (event: KeyboardEvent) => keys.includes(event.key) && event.stopPropagation();
    root.addEventListener("keydown", stop, { capture: true });
  });

/** The right tree, whose capturing listeners do not hear of a key either. */
const early = (key: string) =>
  onceOpen("Tree", () => {
    const stop = (event: KeyboardEvent) => event.key === key && event.stopPropagation();
    window.addEventListener("keydown", stop, { capture: true });
    return () => window.removeEventListener("keydown", stop, { capture: true });
  });

const inEntries = (root: Element, part: string) =>
  root.querySelectorAll<HTMLElement>(`[data-livery="tree.${part}"]`);
/** The right tree, in which the project hears something else about what is chosen. */
const chosenAs = (change: (ids: readonly string[]) => readonly string[]) =>
  withProps("Tree", ({ onSelectedChange }) => ({
    onSelectedChange: (ids: readonly string[]) =>
      (onSelectedChange as (ids: unknown) => void)(change(ids)),
  }));

noticesFlaws(suites.tree, {
  condition: {
    "the name goes on with the buttons": {
      component: spoiled("Tree", (root) => {
        for (const entry of entries(root)) entry.removeAttribute("aria-label");
      }),
      because: "the name with buttons",
    },
    "the condition is not read out": {
      component: spoiled("Tree", (root) => {
        for (const badge of inEntries(root, "badge")) badge.setAttribute("aria-hidden", "true");
      }),
      because: "the name without buttons",
    },
    "the words run into each other": {
      component: spoiled("Tree", (root) => {
        for (const entry of entries(root)) {
          for (const node of [...entry.childNodes]) if (node instanceof Text) node.remove();
        }
      }),
      because: "the words that are seen without buttons",
    },
  },
  actions: {
    "the buttons of every entry are stops": {
      component: early("Tab"),
      because: "focus after {Tab}, wanted eu-central",
    },
    "Down does nothing on a button": {
      component: early("ArrowDown"),
      because: "focus after {ArrowDown}",
    },
    "a press on a button picks the entry": {
      component: withProps("Tree", ({ itemActions, onValueChange }) => ({
        itemActions: (item: { readonly id: string }) => (
          // biome-ignore lint/a11y: it is wrong on purpose
          <span onClick={() => (onValueChange as (id: string) => void)(item.id)}>
            {(itemActions as (item: unknown) => ReactNode)(item)}
          </span>
        ),
      })),
      because: "picked by a press on a button",
    },
  },
  choosing: {
    "a container stands for itself": {
      component: chosenAs((ids) => (ids.length > 1 ? ["eu"] : ids)),
      because: "after a press on a box in part",
    },
    "what is not available is chosen as well": {
      component: withProps("Tree", ({ items }) => ({
        items: (items as Entries).map((entry) => ({ ...entry, disabled: false })),
      })),
      because: "with one that is not available",
    },
    "the box does not say what the entry does": {
      component: spoiled("Tree", (root) => {
        for (const picker of inEntries(root, "picker")) {
          if (picker.dataset.mixed !== undefined) delete picker.dataset.mixed;
        }
      }),
      because: "the boxes after a press on a machine",
    },
    "it does not say that several can be chosen": {
      component: meddled("Tree", (root) => root.removeAttribute("aria-multiselectable")),
      because: "aria-multiselectable",
    },
  },
  "choosing by keyboard": {
    "Space does nothing": { component: without(" "), because: "after Space" },
    "Shift does nothing": {
      component: meddled("Tree", (root) => {
        const alone = (event: KeyboardEvent) =>
          Object.defineProperty(event, "shiftKey", { value: false });
        root.addEventListener("keydown", alone, { capture: true });
      }),
      because: "after Shift and Space",
    },
    "Ctrl and A does nothing": { component: without("a"), because: "after Ctrl and A" },
  },
  "chosen by the project": {
    "the ID of a container is not known": {
      component: withProps("Tree", ({ selected }) => ({
        selected: (selected as readonly string[]).filter((id) => id !== "eu-1"),
      })),
      because: "the boxes",
    },
    "what is not in the list is forgotten": {
      component: chosenAs((ids) => ids.filter((id) => id !== "gone")),
      because: "given",
    },
    "it keeps what is chosen itself": {
      component: withProps("Tree", ({ selected }) => ({
        selected: undefined,
        defaultSelected: selected,
      })),
      because: "until the project says otherwise",
    },
    "a box with some looks like one with all": {
      component: spoiled("Tree", (root) => {
        for (const path of root.querySelectorAll('[data-livery="checkbox.mark"] path')) {
          path.setAttribute("d", "M5 12h14");
        }
      }),
      because: "tell a box with some from one with all",
    },
  },
  steps: {
    "an entry hardly moves": {
      component: meddled("Tree", (root) => root.style.setProperty("--livery-depth", "9")),
      because: "a step in a narrow place",
    },
    "every step is as wide, however deep it goes": {
      component: meddled("Tree", (root) => root.style.setProperty("--livery-depth", "1")),
      because: "eleven steps",
    },
  },
  semantics: {
    "it is a list": {
      component: meddled("Tree", (root) => root.setAttribute("role", "list")),
      because: "tree",
    },
    "it does not say how deep an entry is": {
      component: meddled("Tree", (root) => {
        for (const entry of entries(root)) entry.setAttribute("aria-level", "1");
      }),
      because: "level",
    },
    "an entry that contains nothing says that it is closed": {
      component: meddled("Tree", (root) => {
        for (const entry of entries(root)) {
          if (!entry.hasAttribute("aria-expanded")) entry.setAttribute("aria-expanded", "false");
        }
      }),
      because: "open",
    },
  },
  stop: {
    "every entry is a stop": {
      component: meddled("Tree", (root) => {
        for (const entry of entries(root)) entry.setAttribute("tabindex", "0");
      }),
      because: "focus after Tab",
    },
    "it always starts at the top": {
      component: meddled("Tree", (root) => {
        for (const [index, entry] of entries(root).entries()) {
          entry.setAttribute("tabindex", index === 0 ? "0" : "-1");
        }
      }),
      because: "picked: archive",
    },
  },
  keys: {
    "Left does nothing": { component: without("ArrowLeft"), because: "after {ArrowLeft}" },
    "Home does nothing": { component: without("Home"), because: "after {Home}" },
    "the star does nothing": { component: without("*"), because: "entries after *" },
  },
  direction: {
    "Right always opens": {
      component: meddled("Tree", (root) => root.setAttribute("dir", "ltr")),
      because: "entries after Left",
    },
  },
  find: {
    "letters do nothing": { component: without("a"), because: "typed" },
    "Space picks in the middle of a word": { component: without(" "), because: "typed: api p" },
  },
  pick: {
    "Space does nothing": { component: without(" "), because: "after Space" },
    "all can be picked": {
      component: withProps("Tree", ({ items }) => ({
        items: (items as Entries).map((entry) => ({ ...entry, disabled: false })),
      })),
      because: "not available",
    },
  },
  toggle: {
    "the toggle picks as well": {
      component: withProps("Tree", ({ onOpenItemsChange, onValueChange }) => ({
        onOpenItemsChange: (ids: unknown) => {
          (onOpenItemsChange as (ids: unknown) => void)(ids);
          (onValueChange as (id: string) => void)("eu");
        },
      })),
      because: "picked by the toggle",
    },
    "an entry opens only on the toggle": {
      component: withProps("Tree", ({ onOpenItemsChange }) => ({
        onOpenItemsChange: (ids: unknown) => {
          const pressed = window.event?.target as Element;
          const toggle = pressed.closest('[data-livery="tree.toggle"]');
          if (toggle) (onOpenItemsChange as (ids: unknown) => void)(ids);
        },
      })),
      because: "after a press on the entry",
    },
  },
  controlled: {
    "it keeps what is open itself": {
      component: withProps("Tree", () => ({ openItems: undefined })),
      because: "entries",
    },
    "it keeps what is picked itself": {
      component: withProps("Tree", () => ({ value: undefined, defaultValue: undefined })),
      because: "picked by a press",
    },
    "it takes null for left out": {
      component: withProps("Tree", ({ value }) => ({ value: value ?? undefined })),
      because: "picked with null",
    },
  },
  reveal: {
    "the picked entry is hidden": {
      component: withProps("Tree", () => ({ defaultOpenItems: [] })),
      because: "entries",
    },
  },
  focus: {
    "the focus is lost": {
      component: meddled("Tree", (root, { openItems }) => {
        const closed = (openItems as readonly string[]).length === 0;
        if (closed && root.contains(document.activeElement)) {
          (document.activeElement as HTMLElement).blur();
        }
      }),
      because: "focus after its branch was closed",
    },
    "the focus goes to the top": {
      component: meddled("Tree", (root, { items }) => {
        const gone = (items as Entries).every(({ id }) => id !== "db");
        if (gone) entries(root)[0]?.focus();
      }),
      because: "focus after it was deleted",
    },
  },
  loading: {
    "it says empty before it knows": {
      component: withProps("Tree", ({ items }) => ({
        items: (items as Entries).map((entry) => ({ ...entry, busy: false })),
      })),
      because: "aria-busy of the entry",
    },
    "the entries go while the tree is loaded again": {
      component: withProps("Tree", ({ items, busy }) => ({ items: busy ? [] : items })),
      because: "entries while busy",
    },
  },
});
