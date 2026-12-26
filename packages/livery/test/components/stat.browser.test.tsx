import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, unmoved, withProps } from "../flaws.tsx";

noticesFlaws(suites.stat, {
  count: unmoved("Stat", '"figure" with data-digit'),
  semantics: {
    "it is not a group": {
      component: meddled("Stat", (root) => root.removeAttribute("role")),
      because: "role",
    },
    "it hides the unit": {
      component: meddled("Stat", (root) =>
        root.querySelector('[data-livery="stat.unit"]')?.setAttribute("aria-hidden", "true"),
      ),
      because: "414 ms",
    },
  },
  figures: {
    "it writes bytes as a plain number": {
      component: withProps("Stat", () => ({ measure: "number" })),
      because: "percent",
    },
    "it leaves out the cents": {
      component: withProps("Stat", ({ value, unit }) => ({
        value: unit ? Math.round(Number(value)) : value,
      })),
      because: "a plain number with decimals",
    },
  },
  zero: {
    "it takes zero for nothing": {
      component: withProps("Stat", ({ value }) => ({ value: value || null })),
      because: "zero",
    },
    "it takes nothing for zero": {
      component: withProps("Stat", ({ value }) => ({ value: value ?? 0 })),
      because: "not known",
    },
  },
  change: {
    "it only shows an arrow": {
      component: meddled("Stat", (root) =>
        root.querySelector('[data-livery="stat.change"] [data-livery-hidden]')?.remove(),
      ),
      because: "8.9% more",
    },
    "it compares the wrong way round": {
      component: withProps("Stat", ({ value, previous }) => ({ value: previous, previous: value })),
      because: "380 to 414",
    },
  },
  status: {
    "it only shows a colour": {
      component: meddled("Stat", (root) =>
        root.querySelector('[data-livery="icon"]')?.removeAttribute("aria-label"),
      ),
      because: "without words",
    },
  },
  loading: {
    "it throws the old figure away": {
      component: withProps("Stat", ({ busy, value }) => ({ value: busy ? null : value })),
      because: "old figure",
    },
    "it does not say that it is loading": {
      component: meddled("Stat", (root) => root.removeAttribute("aria-busy")),
      because: "to be",
    },
  },
  address: {
    "it leads nowhere": {
      component: withProps("Stat", () => ({ href: undefined })),
      because: "length",
    },
  },
});
