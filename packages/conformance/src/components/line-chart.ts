import { lineChart } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { chartChecks, chartReach } from "../shared/chart.ts";
import { movesCheck } from "../shared/moves.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const day = "2026-03-01";
const at = (hour: number, minute = 0) =>
  `${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`;

const points = (...values: (number | null)[]) =>
  values.map((value, index) => ({ at: at(index), value }));

const series = [
  { id: "fra", label: "Frankfurt", points: points(380, 402, 640, 414) },
  { id: "sin", label: "Singapore", points: points(720, 700, null, 690) },
];

const base = { label: "Response time", series, unit: "ms" };
const events = [{ id: "deploy", label: "Deployed v2.4", at: at(2), status: "info" }] as const;
const stretches = [
  { id: "work", label: "Maintenance", start: at(1), end: at(2), status: "warning" },
] as const;

const center = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

export const lineChartSuite = defineSuite(lineChart, {
  base,
  samples: {
    events,
    stretches,
    limits: [{ id: "alert", label: "Alert", value: 600, status: "danger" }],
  },
  reach: {
    ...chartReach(lineChart, { series: [] }),
    area: { props: { figures: "amounts" } },
    note: {
      props: { events, stretches },
      act: async () => {
        await userEvent.tab();
        await userEvent.tab();
        await userEvent.keyboard("{ArrowLeft}");
        await settled();
      },
    },
    limit: {
      props: { limits: [{ id: "alert", label: "Alert", value: 600, status: "danger" }] },
    },
  },
  checks: {
    glide: movesCheck(lineChart, {
      requires: "says where a line was when the time goes on",
      part: "line",
      from: base,
      to: {
        ...base,
        series: [{ id: "fra", label: "Frankfurt", points: points(380, 402, 640, 414, 500) }],
      },
      sign: "data-moving",
      gives: ["move-x", "move-y", "scale-x", "scale-y"],
    }),
    ...chartChecks(lineChart, {
      base,
      empty: { ...base, series: [{ id: "fra", label: "Frankfurt", points: [] }] },
      first: ["380 ms", "720 ms"],
      last: ["414 ms", "690 ms"],
      names: ["Frankfurt", "Singapore"],
      length: 4,
    }),
    gaps: {
      requires: "leaves a gap where nothing was measured, and says so at the cursor",
      async run(target) {
        const pieces = (index: number) =>
          findParts(lineChart, "line")[index]?.getAttribute("d")?.match(/M/g)?.length;
        await mount(target, "LineChart", base);
        await settled();
        expect(pieces(0), "pieces without a gap").toBe(1);
        expect(pieces(1), "pieces with a gap").toBe(2);
        getPart(lineChart, "plot").focus();
        await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}");
        const said = getPart(lineChart, "plot").getAttribute("aria-valuetext");
        expect(said).toMatch(/Singapore: no data/);
      },
    },
    time: {
      requires: "is as wide as the time asked for, also where there is no data",
      async run(target) {
        const width = () => {
          const line = findParts(lineChart, "line")[0]?.getBoundingClientRect().width ?? 0;
          return line / getPart(lineChart, "drawing").getBoundingClientRect().width;
        };
        await mount(target, "LineChart", base);
        await settled();
        expect(width(), "share of the line without start and end").toBeGreaterThan(0.95);
        const [start, end] = [at(0), "2026-03-02T00:00:00Z"];
        await mount(target, "LineChart", { ...base, start, end });
        await settled();
        // Three hours of 24.
        expect(width(), "share of the line in a day").toBeGreaterThan(0.1);
        expect(width(), "share of the line in a day").toBeLessThan(0.15);
      },
    },
    scale: {
      requires: "starts at zero unless `min` says otherwise, and reaches limits and values",
      async run(target) {
        const levels = () => findParts(lineChart, "level").map(({ textContent }) => textContent);
        const inside = () => {
          const drawing = getPart(lineChart, "drawing").getBoundingClientRect();
          const limit = getPart(lineChart, "limit").getBoundingClientRect();
          return limit.top >= drawing.top - 1 && limit.bottom <= drawing.bottom + 1;
        };
        const limits = [{ id: "alert", label: "Alert", value: 2000 }];
        await mount(target, "LineChart", { ...base, limits });
        await settled();
        expect(levels()[0], "lowest figure of the scale").toBe("0");
        expect(inside(), "a limit above all values is in the drawing").toBe(true);
        const uptime = [{ id: "up", label: "Uptime", points: points(99.9, 100, 99.7) }];
        await mount(target, "LineChart", {
          ...base,
          measure: "percent",
          series: uptime,
          min: 99,
          max: 100,
        });
        await settled();
        expect(levels()[0], "lowest figure with min").toBe("99%");
        expect(levels().at(-1), "highest figure with max").toBe("100%");
      },
    },
    order: {
      requires: "keeps the colour of a series when another one has no data",
      async run(target) {
        const colour = () => {
          const line = findParts(lineChart, "line").at(-1);
          return line && getComputedStyle(line).stroke;
        };
        await mount(target, "LineChart", base);
        await settled();
        const before = colour();
        const [first, second] = series;
        await mount(target, "LineChart", {
          ...base,
          series: [{ ...first, points: [] }, second],
        });
        await settled();
        expect(findParts(lineChart, "line")).toHaveLength(1);
        expect(colour(), "colour of the second series").toBe(before);
      },
    },
    notes: {
      requires: "names events and stretches at the cursor and in the description of a limit",
      async run(target) {
        await mount(target, "LineChart", {
          ...base,
          events,
          stretches,
          limits: [{ id: "alert", label: "Alert", value: 600 }],
        });
        await settled();
        const plot = getPart(lineChart, "plot");
        plot.focus();
        await userEvent.keyboard("{End}{ArrowLeft}");
        expect(plot.getAttribute("aria-valuetext")).toMatch(/Deployed v2\.4.*Maintenance/);
        await userEvent.keyboard("{ArrowRight}");
        expect(plot.getAttribute("aria-valuetext"), "after them").not.toMatch(/Deployed/);
        expect(plot).toHaveAccessibleDescription(expect.stringMatching(/Alert at 600\sms/));
      },
    },
    limits: {
      requires:
        "writes the name of a limit where no series runs through it, as long as there is such a place",
      async run(target) {
        const limits = [{ id: "alert", label: "Alert", value: 600 }];
        for (const [where, values] of [
          ["the end", [200, 200, 200, 640]],
          ["the start and the end", [640, 200, 200, 640]],
          ["above", [660, 640, 650, 640]],
        ] as const) {
          const one = [{ id: "fra", label: "Frankfurt", points: points(...values) }];
          await mount(target, "LineChart", { ...base, series: one, limits });
          await settled();
          const name = getPart(lineChart, "name").getBoundingClientRect();
          const line = getPart(lineChart, "line") as unknown as SVGPathElement;
          const place = line.getScreenCTM();
          const length = line.getTotalLength();
          const hits = Array.from({ length: 400 }, (_, step) =>
            line.getPointAtLength((step / 399) * length).matrixTransform(place ?? undefined),
          ).filter(
            ({ x, y }) => x > name.left && x < name.right && y > name.top && y < name.bottom,
          );
          expect(hits, `points of a line at ${where} under the name of the limit`).toEqual([]);
        }
      },
    },
    figures: {
      requires: "writes figures below each other in the table, and words from their start",
      async run(target) {
        await mount(target, "LineChart", { ...base, events });
        await userEvent.click(getPart(lineChart, "head").querySelector("button") as HTMLElement);
        await settled();
        const heads = findParts(lineChart, "column");
        const ends = (element: Element) => /end|right/.test(getComputedStyle(element).textAlign);
        const shows = (all: Element[]) =>
          all.map((one) => [one.hasAttribute("data-numeric"), ends(one)]);
        const [words, figures] = [
          [false, false],
          [true, true],
        ];
        const right = [words, figures, figures, words];
        expect(shows(heads), "the heads").toEqual(right);
        expect(shows(findParts(lineChart, "cell").slice(0, 4)), "the first row").toEqual(right);
      },
    },
    pointer: {
      requires: "reads the moment nearest to the pointer, for all series at once",
      async run(target) {
        await mount(target, "LineChart", base);
        await settled();
        const plot = getPart(lineChart, "plot");
        const { width } = plot.getBoundingClientRect();
        await userEvent.hover(plot, { position: { x: width * 0.3, y: 20 } });
        await poll(() => findParts(lineChart, "reading").length, { message: "readings" }).toBe(2);
        expect(getPart(lineChart, "tooltip").textContent).toMatch(/402\sms.*700\sms/);
        const cursor = center(getPart(lineChart, "cursor")).x;
        const left = plot.getBoundingClientRect().left;
        expect((cursor - left) / width, "place of the cursor").toBeCloseTo(1 / 3, 1);
      },
    },
  },
});
