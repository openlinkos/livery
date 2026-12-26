import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { always, noticesFlaws, onceOpen, set, spoiled, unmoved, withProps } from "../flaws.tsx";
import { composingFlaws } from "../shared/input-method.tsx";
import { dialogFlaws, modalFlaws } from "../shared/overlays.tsx";

type Work = () => Promise<void> | undefined;

const buttons = (root: HTMLElement) =>
  root.querySelectorAll<HTMLElement>('[data-livery="confirm-dialog.actions"] button');

noticesFlaws(suites.confirmDialog, {
  outcome: unmoved("ConfirmDialog", "data-outcome"),
  ...dialogFlaws("ConfirmDialog"),
  modal: modalFlaws("ConfirmDialog"),
  "way-out": {
    "the focus is on the button that does it": {
      component: onceOpen("ConfirmDialog", (root) => {
        root.addEventListener("focusin", () => buttons(root)[0]?.focus());
      }),
      because: "focus",
    },
    "the way out confirms as well": {
      component: withProps("ConfirmDialog", ({ onOpenChange, onConfirm }) => ({
        onOpenChange: (open: boolean) => {
          (onOpenChange as (open: boolean) => void)(open);
          (onConfirm as Work)();
        },
      })),
      because: "confirmed",
    },
  },
  beside: {
    "a press beside it closes it": {
      component: onceOpen("ConfirmDialog", (root) => {
        const scrim = document.querySelector('[data-livery="confirm-dialog.scrim"]');
        scrim?.addEventListener("click", () => buttons(root)[1]?.click());
      }),
      because: "open after a press beside it",
    },
  },
  confirm: {
    "it is called twice": {
      component: withProps("ConfirmDialog", ({ onConfirm }) => ({
        onConfirm: () => {
          (onConfirm as Work)();
          (onConfirm as Work)();
        },
      })),
      because: "what onConfirm gave",
    },
    "it stays open": {
      component: withProps("ConfirmDialog", () => ({ open: true })),
      because: "parts that are open",
    },
  },
  busy: {
    "it closes at once": {
      component: withProps("ConfirmDialog", ({ onConfirm }) => ({
        onConfirm: () => {
          (onConfirm as Work)();
        },
      })),
      because: "busy",
    },
    "it can be started twice": {
      component: withProps("ConfirmDialog", ({ onConfirm }) => ({
        onConfirm: () => {
          (onConfirm as Work)();
          return (onConfirm as Work)();
        },
      })),
      because: "started",
    },
    "it never closes": {
      component: withProps("ConfirmDialog", () => ({ open: true })),
      because: "parts that are open",
    },
  },
  failure: {
    "it closes as if it had worked": {
      component: withProps("ConfirmDialog", ({ onConfirm }) => ({
        onConfirm: () => (onConfirm as Work)()?.catch(() => {}),
      })),
      because: "error",
    },
    "the failure is not announced": {
      component: spoiled("ConfirmDialog", (root) =>
        set(root.querySelector('[role="alert"]'), "role", "note"),
      ),
      because: "role",
    },
    "the old words stay": {
      component: onceOpen("ConfirmDialog", (root) => {
        let old: Node | undefined;
        always(root, () => {
          // One that is only leaving is gone.
          const error = root.querySelector(
            '[data-livery="confirm-dialog.error"]:not([data-ending-style])',
          );
          if (error) old = error.cloneNode(true);
          else if (old) root.append(old);
        });
      }),
      because: "old error",
    },
  },
  "closed-early": {
    "it closes a second time": {
      component: withProps("ConfirmDialog", ({ onConfirm, onOpenChange }) => ({
        onConfirm: async () => {
          await (onConfirm as Work)();
          (onOpenChange as (open: boolean) => void)(false);
        },
      })),
      because: "what onOpenChange gave",
    },
  },
  phrase: {
    "anything will do": {
      component: onceOpen("ConfirmDialog", (root, { onConfirm }) => {
        root.addEventListener("click", ({ target }) => {
          if (buttons(root)[0]?.contains(target as Node)) (onConfirm as Work)();
        });
      }),
      because: "confirmed with something else",
    },
    "Enter does nothing": {
      component: onceOpen("ConfirmDialog", (root) => {
        root.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.stopPropagation();
        });
      }),
      because: "parts that are open",
    },
    "the field does not say what is wrong": {
      component: spoiled("ConfirmDialog", (root) =>
        set(root.querySelector("input"), "aria-describedby", null),
      ),
      because: "accessible description",
    },
  },
  composing: composingFlaws("ConfirmDialog", () =>
    document.querySelector<HTMLElement>('[data-livery="confirm-dialog.actions"] button')?.click(),
  ),
  items: {
    "they are not read when it opens": {
      component: onceOpen("ConfirmDialog", (root) => {
        root.setAttribute(
          "aria-describedby",
          root.getAttribute("aria-describedby")?.split(" ")[0] ?? "",
        );
      }),
      because: "Monitors",
    },
    "the numbers are missing": {
      component: withProps("ConfirmDialog", ({ items }) => ({
        items: (items as readonly object[]).map((item) => ({ ...item, count: undefined })),
      })),
      because: 'no part "count"',
    },
    "the keyboard cannot scroll them": {
      component: spoiled("ConfirmDialog", (root) =>
        set(root.querySelector("ul"), "tabindex", "-1"),
      ),
      because: "the keyboard reaches the list",
    },
  },
});
