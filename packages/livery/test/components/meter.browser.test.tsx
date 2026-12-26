import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, unmoved, withProps } from "../flaws.tsx";
import { gaugeFlaws } from "../shared/gauges.tsx";

noticesFlaws(suites.meter, {
  resize: unmoved("Meter", '"fill" with data-moving'),
  ...gaugeFlaws("Meter"),
  unknown: {
    "it takes what is not known for zero": {
      component: withProps("Meter", ({ value }) => ({ value: value ?? 0 })),
      because: "not known",
    },
  },
  limit: {
    "it rounds up to the limit": {
      component: withProps("Meter", ({ value }) => ({
        value: Number(Number(value).toPrecision(3)),
      })),
      because: "99.996",
    },
  },
  loading: {
    "it throws the old figure away": {
      component: withProps("Meter", ({ busy, value }) => ({ value: busy ? null : value })),
      because: "no part",
    },
    "it does not say that it is loading": {
      component: meddled("Meter", (root) => root.removeAttribute("aria-busy")),
      because: "aria-busy",
    },
    "it does not say that it is old": {
      component: withProps("Meter", () => ({ stale: false })),
      because: "said about an old figure",
    },
  },
});
