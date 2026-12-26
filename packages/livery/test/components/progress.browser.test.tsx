import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, unmoved, withProps } from "../flaws.tsx";
import { gaugeFlaws } from "../shared/gauges.tsx";

noticesFlaws(suites.progress, {
  resize: unmoved("Progress", '"fill" with data-moving'),
  ...gaugeFlaws("Progress"),
  unknown: {
    "it takes what is not known for nothing": {
      component: withProps("Progress", ({ value }) => ({ value: value ?? 0 })),
      because: "aria-valuenow",
    },
    "it looks like a part of the track": {
      component: meddled("Progress", (root) => {
        const fill = root.querySelector<HTMLElement>('[data-livery="progress.fill"]');
        if (fill) fill.style.inlineSize = "30%";
      }),
      because: "length of the fill",
    },
  },
  advance: {
    "it stops at the start": {
      component: withProps("Progress", () => ({ value: 1 })),
      because: "aria-valuenow at the end",
    },
  },
});
