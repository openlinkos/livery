import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { always, meddled, noticesFlaws, onceOpen, set, spoiled, withProps } from "../flaws.tsx";
import { deaf } from "../shared/charts.tsx";

noticesFlaws(suites.time, {
  machine: {
    "computers cannot read it": {
      component: meddled("Time", (root) => root.removeAttribute("datetime")),
      because: "relative",
    },
  },
  relative: {
    "it always has the day": {
      component: withProps("Time", () => ({ format: "day" })),
      because: "-2 seconds away",
    },
  },
  goes: {
    "it stands still": {
      component: onceOpen("Time", (root) => {
        const text = root.textContent;
        return always(root, () => {
          if (root.textContent !== text) root.textContent = text;
        });
      }),
      because: "after two seconds",
    },
  },
  zone: {
    "it takes a day for midnight in Greenwich": {
      component: withProps("Time", ({ at }) => ({ at: new Date(String(at)).toISOString() })),
      because: "a day as",
    },
    "it writes only the day": {
      component: withProps("Time", () => ({ format: "day" })),
      because: "exact",
    },
  },
  exact: {
    "it does nothing for a pointer": {
      component: withProps("Time", () => ({ format: "exact" })),
      because: "tooltips under the pointer",
    },
    "a screen reader does not say it": {
      component: spoiled("Time", (root) => set(root, "aria-describedby", null)),
      because: "what a screen reader says",
    },
  },
  touch: {
    "it does nothing for a finger": {
      component: deaf("Time", "pointerup"),
      because: "tooltips after a tap",
    },
  },
  unreadable: {
    "it shows something else": {
      component: withProps("Time", ({ at }) => ({
        at: Number.isNaN(Date.parse(String(at))) ? "Invalid Date" : at,
      })),
      because: "for “",
    },
  },
});
