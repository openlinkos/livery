import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

type Values = readonly (number | null)[];

noticesFlaws(suites.sparkline, {
  semantics: {
    "it only says its label": {
      component: meddled<SVGSVGElement>("Sparkline", (root, { label }) =>
        root.setAttribute("aria-label", String(label)),
      ),
      because: "to contain",
    },
    "it is a group and not an image": {
      component: meddled<SVGSVGElement>("Sparkline", (root) => root.setAttribute("role", "group")),
      because: "role",
    },
  },
  figures: {
    "it writes plain numbers": {
      component: withProps("Sparkline", () => ({ measure: "number" })),
      because: "percent",
    },
  },
  empty: {
    "it takes what is not known for nothing": {
      component: withProps("Sparkline", ({ values }) => ({
        values: (values as Values).map((value) => value ?? 0),
      })),
      because: "no data",
    },
  },
  gaps: {
    "it draws a line across the gap": {
      component: withProps("Sparkline", ({ values }) => ({
        values: (values as Values).filter((value) => value !== null),
      })),
      because: "pieces with a gap",
    },
    "it shows only the last value": {
      component: meddled<SVGSVGElement>("Sparkline", (root) => {
        const dot = root.querySelector('[data-livery="sparkline.dot"]');
        const last = dot?.getAttribute("d")?.split("M").at(-1);
        dot?.setAttribute("d", `M${last}`);
      }),
      because: "from the first dot to the last",
    },
  },
  peaks: {
    "it takes only every hundredth value": {
      component: withProps("Sparkline", ({ values }) => ({
        values: (values as Values).filter((_, index) => index % 100 === 0),
      })),
      because: "900",
    },
  },
});
