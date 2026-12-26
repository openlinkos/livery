import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { beside, noticesFlaws, onceOpen, set, spoiled, withProps } from "../flaws.tsx";
import {
  changedFlaws,
  dialogFlaws,
  distanceFlaws,
  enteredFlaws,
  sheetFlaws,
} from "../shared/overlays.tsx";

const named = (name: string) =>
  [...document.querySelectorAll("button")].find((button) => button.textContent === name);

noticesFlaws(suites.drawer, {
  ...dialogFlaws("Drawer"),
  changed: changedFlaws("Drawer"),
  entered: enteredFlaws("Drawer"),
  ...sheetFlaws("Drawer"),
  distance: distanceFlaws("Drawer"),
  beside: {
    "the page is out of reach": {
      component: beside("Drawer", () => {
        const button = named("First");
        if (button) button.inert = true;
        return undefined;
      }),
      because: "the page is hidden",
    },
    "a press beside it closes it": {
      component: onceOpen("Drawer", (root) => {
        named("First")?.addEventListener("click", () => root.querySelector("button")?.click());
      }),
      because: "open after a press beside it",
    },
  },
  follow: {
    "nobody hears that it changed": {
      component: spoiled("Drawer", (root) => set(root.querySelector("h2"), "aria-live", null)),
      because: "the title is announced",
    },
    "it takes the focus": {
      component: beside("Drawer", ({ title }) => {
        if (title === "db-primary") {
          document.querySelector<HTMLElement>("[data-livery=drawer]")?.focus();
        }
        return undefined;
      }),
      because: "focus",
    },
  },
  back: {
    "the focus goes to what opened it": {
      component: beside("Drawer", () => {
        const turn = ({ target }: FocusEvent) => {
          const gone = document.querySelector("[data-livery=drawer]") === null;
          if (gone && target === named("Second")) named("Open it")?.focus();
        };
        addEventListener("focusin", turn);
        return () => removeEventListener("focusin", turn);
      }),
      because: "focus after it closed",
    },
  },
  "escape-elsewhere": {
    "it closes as well": {
      component: beside("Drawer", () => {
        const close = ({ key }: KeyboardEvent) => {
          if (key !== "Escape") return;
          document.querySelector<HTMLElement>("[data-livery='drawer.close'] button")?.click();
        };
        addEventListener("keydown", close, true);
        return () => removeEventListener("keydown", close, true);
      }),
      because: "still open",
    },
  },
  narrow: {
    "it leaves a strip of the page": {
      component: onceOpen("Drawer", (root) => {
        root.style.inlineSize = "300px";
      }),
      because: "its size",
    },
    "the page is in reach": {
      component: beside("Drawer", () => {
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
  },
  told: {
    "it says it twice": {
      component: withProps("Drawer", ({ onOpenChange }) => ({
        onOpenChange: (open: boolean) => {
          (onOpenChange as (open: boolean) => void)(open);
          (onOpenChange as (open: boolean) => void)(open);
        },
      })),
      because: "what onOpenChange gave",
    },
    "the button has no name": {
      component: spoiled("Drawer", (root) => set(root.querySelector("button"), "aria-label", null)),
      because: "accessible name",
    },
  },
});
