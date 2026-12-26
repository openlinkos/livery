import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { noticesFlaws, onceOpen, spoiled, unmoved, withProps } from "../flaws.tsx";
import { chartFlaws, deaf } from "../shared/charts.tsx";

type Series = readonly {
  readonly points: readonly { readonly at: string; readonly value: number | null }[];
}[];

noticesFlaws(suites.lineChart, {
  glide: unmoved("LineChart", '"line" with data-moving'),
  ...chartFlaws("LineChart", {
    keepOnlyLast: ({ series }) => ({
      series: (series as Series).map((entry) => ({ ...entry, points: entry.points.slice(-1) })),
    }),
    nothing: { series: [] },
  }),
  gaps: {
    "it draws a line across": {
      component: withProps("LineChart", ({ series }) => ({
        series: (series as Series).map((entry) => ({
          ...entry,
          points: entry.points.filter(({ value }) => value !== null),
        })),
      })),
      because: "pieces with a gap",
    },
    "it takes what is not known for zero": {
      component: withProps("LineChart", ({ series }) => ({
        series: (series as Series).map((entry) => ({
          ...entry,
          points: entry.points.map(({ at, value }) => ({ at, value: value ?? 0 })),
        })),
      })),
      because: "pieces with a gap",
    },
  },
  time: {
    "it is as wide as its data": {
      component: withProps("LineChart", () => ({ start: undefined, end: undefined })),
      because: "share of the line in a day",
    },
  },
  scale: {
    "it always cuts the scale": {
      component: withProps("LineChart", ({ min }) => ({ min: min ?? 300 })),
      because: "lowest figure of the scale",
    },
    "it never cuts the scale": {
      component: withProps("LineChart", () => ({ min: undefined })),
      because: "lowest figure with min",
    },
  },
  order: {
    "it leaves out a series without data": {
      component: withProps("LineChart", ({ series }) => ({
        series: (series as Series).filter(({ points }) => points.length > 0),
      })),
      because: "colour of the second series",
    },
  },
  notes: {
    "it does not name them at the cursor": {
      component: withProps("LineChart", () => ({ events: undefined })),
      because: "Deployed",
    },
    "it does not name the limit": {
      component: withProps("LineChart", () => ({ limits: undefined })),
      because: "Alert",
    },
  },
  limits: {
    "the name is always at the end": {
      component: spoiled("LineChart", (root) => {
        for (const name of root.querySelectorAll<HTMLElement>("[data-livery='line-chart.name']")) {
          name.style.setProperty("--livery-x", "1");
        }
      }),
      because: "a line at the end",
    },
  },
  figures: {
    "all of it stands at the end": {
      component: onceOpen("LineChart", (root) => {
        root.style.textAlign = "end";
        const words = document.createElement("style");
        words.textContent = "[data-livery='line-chart.cell'] { text-align: inherit !important }";
        root.append(words);
      }),
      because: "the first row",
    },
  },
  pointer: {
    "it does nothing for a pointer": {
      component: deaf("LineChart", "pointermove"),
      because: "readings",
    },
    "it only reads the first series": {
      component: withProps("LineChart", ({ series }) => ({ series: [(series as Series)[0]] })),
      because: "readings",
    },
  },
});
