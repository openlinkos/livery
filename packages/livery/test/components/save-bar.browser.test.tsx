import "@openlinkos/livery/base.css";
import { SaveBar } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import type { SaveBarProps } from "@openlinkos/livery-spec";
import { beside, meddled, noticesFlaws, set, withProps } from "../flaws.tsx";

type AnyProps = Readonly<Record<string, unknown>>;
type Items = SaveBarProps["items"];

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="save-bar.${name}"]`);

/** Everything that is read when it changes, out of reach of assistive technology. */
function hush() {
  for (const region of document.querySelectorAll("[role=status]")) region.removeAttribute("role");
}

noticesFlaws(suites.saveBar, {
  presence: {
    "it is always there": {
      component: withProps("SaveBar", ({ items }) => ({
        items: (items as Items).length > 0 ? items : [{ id: "none", label: "Nothing" }],
      })),
      because: "without changes",
    },
    "nobody hears it": {
      component: beside("SaveBar", () => {
        hush();
        return undefined;
      }),
      because: "what is read with a change",
    },
    "it comes together with what reads it": {
      component: (props: AnyProps) =>
        (props.items as Items).length > 0 && <SaveBar {...(props as unknown as SaveBarProps)} />,
      because: "what was there before to read it",
    },
  },
  words: {
    "it has no name": {
      component: meddled("SaveBar", (root) => root.removeAttribute("aria-labelledby")),
      because: "role",
    },
    "all are shown": {
      component: meddled("SaveBar", (root) => {
        const extra = document.createElement("span");
        extra.dataset.livery = "save-bar.label";
        part(root, "list")?.append(extra);
      }),
      because: "the changes",
    },
    "the others are left out": {
      component: withProps("SaveBar", ({ items }) => ({ items: (items as Items).slice(0, 3) })),
      because: "5",
    },
  },
  empty: {
    "it shows nothing": {
      component: meddled("SaveBar", (root) => part(root, "before")?.replaceChildren()),
      because: "what it was",
    },
  },
  actions: {
    "it is called twice": {
      component: withProps("SaveBar", ({ onSave }) => ({
        onSave: () => {
          (onSave as () => void)();
          (onSave as () => void)();
        },
      })),
      because: "after Save",
    },
    "it gives the event": {
      component: withProps("SaveBar", ({ onDiscard }) => ({
        onDiscard: () => (onDiscard as (value: unknown) => void)("event"),
      })),
      because: "after Discard",
    },
  },
  form: {
    "Discard sends it": {
      component: withProps("SaveBar", () => ({
        onDiscard: () => document.querySelector("form")?.requestSubmit(),
      })),
      because: "sent by Discard",
    },
    "Save does nothing": {
      component: withProps("SaveBar", () => ({ onSave: () => {} })),
      because: "sent by Save",
    },
  },
  busy: {
    "it is not said": {
      component: withProps("SaveBar", () => ({ busy: false })),
      because: "what is read",
    },
    "the focus is lost": {
      component: meddled("SaveBar", (root, { busy }) => {
        if (busy) root.querySelector("button")?.blur();
      }),
      because: "the focus",
    },
    "it can be pressed": {
      component: meddled("SaveBar", (root, { busy, onDiscard }) => {
        if (busy) root.addEventListener("keydown", onDiscard as () => void, { once: true });
      }),
      because: "presses while it is saving",
    },
  },
  error: {
    "it is not read": {
      component: meddled("SaveBar", (root) => set(part(root, "error"), "role", null)),
      because: "role",
    },
  },
  focus: {
    "the focus is lost": {
      component: beside("SaveBar", ({ items }) => {
        if ((items as Items).length > 0) return undefined;
        const leave = ({ target }: FocusEvent) => (target as HTMLElement).blur();
        addEventListener("focusin", leave);
        return () => removeEventListener("focusin", leave);
      }),
      because: "the focus",
    },
  },
  behind: {
    "it does not stay in view": {
      component: meddled("SaveBar", (root) => {
        root.style.position = "static";
      }),
      because: "the lower edge",
    },
    "it covers the field": {
      component: beside("SaveBar", () => {
        const { scrollIntoView } = Element.prototype;
        Element.prototype.scrollIntoView = () => {};
        return () => {
          Element.prototype.scrollIntoView = scrollIntoView;
        };
      }),
      because: "the lower edge of Region",
    },
  },
});
