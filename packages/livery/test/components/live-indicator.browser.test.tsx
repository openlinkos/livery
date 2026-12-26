import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { beside, meddled, noticesFlaws, set, spoiled, withProps } from "../flaws.tsx";

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="live-indicator.${name}"]`);

noticesFlaws(suites.liveIndicator, {
  words: {
    "it is not read": {
      component: meddled("LiveIndicator", (root) => set(part(root, "condition"), "role", null)),
      because: "role",
    },
    "connecting looks like lost": {
      component: withProps("LiveIndicator", () => ({ busy: false })),
      because: "different words",
    },
    "the button is read as well": {
      component: meddled("LiveIndicator", (root) => {
        if (!root.querySelector("button")) {
          part(root, "condition")?.append(document.createElement("button"));
        }
      }),
      because: "a button that is read as well",
    },
  },
  quiet: {
    "it says the time again and again": {
      component: meddled("LiveIndicator", (root, { since }) => {
        part(root, "condition")?.append(String(since));
      }),
      because: "the words after new data",
    },
  },
  time: {
    "it has no time for machines": {
      component: spoiled("LiveIndicator", (root) =>
        set(root.querySelector("time"), "datetime", null),
      ),
      because: "for machines",
    },
    "it is read out every minute": {
      component: spoiled("LiveIndicator", (root) => set(part(root, "time"), "role", "status")),
      because: "what it is read out with",
    },
  },
  retry: {
    "it gives the event": {
      component: withProps("LiveIndicator", ({ onRetry }) => ({
        onRetry: () => (onRetry as (value: unknown) => void)("event"),
      })),
      because: "what onRetry gave",
    },
    "it can be pressed again": {
      component: withProps("LiveIndicator", () => ({ busy: false })),
      because: "tries",
    },
  },
  focus: {
    "the focus is lost": {
      component: beside("LiveIndicator", ({ stale }) => {
        if (stale) return undefined;
        const leave = ({ target }: FocusEvent) => (target as HTMLElement).blur();
        addEventListener("focusin", leave);
        return () => removeEventListener("focusin", leave);
      }),
      because: "the focus in it",
    },
  },
});
