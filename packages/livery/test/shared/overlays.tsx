import type { ComponentName } from "@openlinkos/livery-spec";
import { beside, type Flaw, onceOpen, set, spoiled, withProps } from "../flaws.tsx";

type Say = ((value: unknown) => void) | undefined;

const soon = (act: () => void) => setTimeout(act, 60);

/** The flaws for `dialogChecks`. */
export function dialogFlaws(name: "ConfirmDialog" | "Dialog" | "Drawer") {
  return {
    semantics: {
      "it has another role": {
        component: onceOpen(name, (root) => root.setAttribute("role", "group")),
        because: "role",
      },
      "it has no name": {
        component: spoiled(name, (root) => set(root, "aria-labelledby", null)),
        because: "accessible name",
      },
      "the description is not read": {
        component: spoiled(name, (root) => set(root, "aria-describedby", null)),
        because: "accessible description",
      },
    },
    trigger: {
      "nothing in it can take the focus": {
        component: onceOpen(name, (root) => {
          root.inert = true;
        }),
        because: "focus inside",
      },
      "Escape does nothing": {
        component: onceOpen(name, (root) => {
          root.addEventListener("keydown", (event) => event.stopPropagation());
        }),
        because: "parts that are open",
      },
      "it says it twice": {
        component: withProps(name, ({ onOpenChange }) => ({
          onOpenChange: (open: boolean) => {
            (onOpenChange as Say)?.(open);
            (onOpenChange as Say)?.(open);
          },
        })),
        because: "what onOpenChange gave",
      },
      "the focus does not come back": {
        component: beside(name, () => {
          const leave = ({ target }: FocusEvent) => {
            const root = document.querySelector('[role*="dialog"]');
            if (!root && target instanceof HTMLButtonElement && target.dataset.seen) target.blur();
            if (root === null) return;
            for (const button of document.querySelectorAll("button")) button.dataset.seen = "yes";
          };
          addEventListener("focusin", leave);
          return () => removeEventListener("focusin", leave);
        }),
        because: "focus after it closed",
      },
    },
    controlled: {
      "it closes by itself": {
        component: withProps(name, ({ open }) => ({ open: undefined, defaultOpen: open })),
        because: "still open",
      },
      "it does not ask": {
        component: withProps(name, () => ({ onOpenChange: undefined })),
        because: "asked with Escape",
      },
    },
    leaving: {
      "it shows what is there now": {
        component: beside(name, ({ open, title }) => {
          const heading = document.querySelector("h2");
          if (!open && heading) heading.textContent = String(title);
          return undefined;
        }),
        because: "the words while it leaves",
      },
    },
    landing: {
      "the focus is lost": {
        component: beside(name, () => {
          const leave = ({ target }: FocusEvent) => {
            if (target instanceof HTMLElement && target.tagName === "MAIN") target.blur();
          };
          addEventListener("focusin", leave);
          return () => removeEventListener("focusin", leave);
        }),
        because: "what has the focus",
      },
    },
  } as const satisfies Record<string, Record<string, Flaw>>;
}

/** The flaws for `modalCheck`. */
export function modalFlaws(name: "ConfirmDialog" | "Dialog") {
  return {
    "the page behind it is read": {
      component: beside(name, () => {
        const timer = setInterval(() => {
          for (const hidden of document.querySelectorAll("[aria-hidden], [inert]")) {
            hidden.removeAttribute("aria-hidden");
            hidden.removeAttribute("inert");
          }
        }, 5);
        return () => clearInterval(timer);
      }),
      because: "the page is hidden",
    },
    "the focus gets out": {
      component: onceOpen(name, (root) => {
        root.addEventListener("keydown", ({ key }) => {
          if (key === "Tab") soon(() => (document.activeElement as HTMLElement).blur());
        });
      }),
      because: "the focus stays inside",
    },
  } as const satisfies Record<string, Flaw>;
}

/** The flaws for `enteredCheck`. */
export function enteredFlaws(name: "Dialog" | "Drawer") {
  return {
    "it does not look into the form": {
      component: spoiled(name, (root) => {
        for (const field of root.querySelectorAll("[name]")) set(field, "name", null);
      }),
      because: "questions after a name",
    },
    "it always asks": {
      component: withProps(name, () => ({ changed: true })),
      because: "questions after nothing was entered",
    },
  } as const satisfies Record<string, Flaw>;
}

/** The flaws for `changedCheck`. */
export function changedFlaws(name: "Dialog" | "Drawer") {
  return {
    "it does not ask": {
      component: withProps(name, () => ({ changed: false })),
      because: "parts that are open",
    },
    "it closes and asks afterwards": {
      component: beside(name, ({ onOpenChange }) => {
        const tell = ({ key }: KeyboardEvent) => {
          if (key === "Escape") (onOpenChange as Say)?.(false);
        };
        addEventListener("keydown", tell, true);
        return () => removeEventListener("keydown", tell, true);
      }),
      because: "nothing closed yet",
    },
  } as const satisfies Record<string, Flaw>;
}

/** The flaws for `distanceCheck`. */
export const distanceFlaws = (name: "Dialog" | "Drawer" | "Popover") =>
  ({
    "the things touch": {
      component: spoiled(name, (root) => {
        const content = root.querySelector<HTMLElement>(
          `[data-livery="${name.toLowerCase()}.content"]`,
        );
        if (content && content.style.gap !== "0px") content.style.gap = "0px";
      }),
      because: "distance",
    },
  }) as const satisfies Record<string, Flaw>;

/** The flaws for `submitCheck` and `scrollingCheck`. */
export function sheetFlaws(name: "Dialog" | "Drawer") {
  const content = (root: Element) =>
    root.querySelector<HTMLElement>(`[data-livery="${name.toLowerCase()}.content"]`);
  return {
    submit: {
      "the button does not send": {
        component: spoiled(name, (root) => set(root.querySelector("[form]"), "form", "another")),
        because: "sent with Enter",
      },
      "it knows only its own kind of form": {
        component: spoiled(name, (root) => {
          if (root.querySelector("form:not([data-livery])")) {
            set(root.querySelector("[form]"), "form", "another");
          }
        }),
        because: "a plain form sent with the button",
      },
      "the form around it is sent as well": {
        component: onceOpen(name, (root) => {
          root.addEventListener("submit", () =>
            document.querySelector<HTMLFormElement>("form:not([id])")?.requestSubmit(),
          );
        }),
        because: "sent to the form around it",
      },
    },
    scrolling: {
      "the buttons are pushed out": {
        component: spoiled(name, (root) => {
          const element = content(root);
          if (element && !element.style.flex) element.style.flex = "none";
        }),
        because: '"actions" in view',
      },
      "the keyboard cannot scroll": {
        component: spoiled(name, (root) => set(content(root), "tabindex", "-1")),
        because: "focus on the content",
      },
    },
  } as const satisfies Record<string, Record<string, Flaw>>;
}

/** The flaws for `landingCheck`. */
export function landingFlaws(name: ComponentName): Readonly<Record<string, Flaw>> {
  return {
    "the focus is lost": {
      component: beside(name, () => () => {
        const leave = ({ target }: FocusEvent) => (target as HTMLElement).blur();
        addEventListener("focusin", leave);
        setTimeout(() => removeEventListener("focusin", leave), 1_200);
      }),
      because: "the focus in what follows it",
    },
    "the next button has it": {
      component: beside(name, () => () => {
        document.querySelector<HTMLElement>("#after button")?.focus();
      }),
      because: "the focus",
    },
  };
}
