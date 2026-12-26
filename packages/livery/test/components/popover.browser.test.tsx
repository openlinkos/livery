import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { beside, noticesFlaws, onceOpen, set, spoiled, withProps } from "../flaws.tsx";
import { distanceFlaws } from "../shared/overlays.tsx";

type Say = (open: boolean) => void;

const named = (name: string) =>
  [...document.querySelectorAll("button")].find((button) => button.textContent === name);

noticesFlaws(suites.popover, {
  distance: distanceFlaws("Popover"),
  name: {
    "it has no name": {
      component: spoiled("Popover", (root) => set(root, "aria-labelledby", "nothing")),
      because: "without a title",
    },
    "the title is not its name": {
      component: withProps("Popover", () => ({ title: undefined })),
      because: "with a title",
    },
  },
  trigger: {
    "it says it twice": {
      component: withProps("Popover", ({ onOpenChange }) => ({
        onOpenChange: (open: boolean) => {
          (onOpenChange as Say | undefined)?.(open);
          (onOpenChange as Say | undefined)?.(open);
        },
      })),
      because: "what onOpenChange gave",
    },
    "the trigger does not say whether it is open": {
      component: beside("Popover", () => {
        named("Open it")?.removeAttribute("aria-expanded");
        return undefined;
      }),
      because: "aria-expanded, closed",
    },
    "the focus stays outside": {
      component: onceOpen("Popover", (root) => {
        root.inert = true;
      }),
      because: "focus inside",
    },
  },
  escape: {
    "Escape does nothing": {
      component: onceOpen("Popover", (root) => {
        root.addEventListener("keydown", (event) => event.stopPropagation());
      }),
      because: "parts that are open",
    },
    "the focus is not in the field": {
      component: onceOpen("Popover", (root) => {
        root.addEventListener("focusin", () => root.focus());
      }),
      because: "focus in the first field",
    },
  },
  leaving: {
    "it stays": {
      component: withProps("Popover", () => ({ open: true })),
      because: "parts that are open",
    },
  },
  page: {
    "the page is out of reach": {
      component: beside("Popover", () => {
        const next = named("Next");
        if (next) next.inert = true;
        return undefined;
      }),
      because: "the page is hidden",
    },
  },
  controlled: {
    "it closes by itself": {
      component: withProps("Popover", ({ open }) => ({ open: undefined, defaultOpen: open })),
      because: "still open",
    },
  },
  above: {
    "it is under the dialog": {
      component: onceOpen("Popover", (root) => {
        const place = root.parentElement;
        if (place) place.style.zIndex = "auto";
      }),
      because: "what is seen in its middle",
    },
  },
});
