import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import {
  chartMessages,
  chartParts,
  chartProps,
  chartStates,
  chartVariables,
} from "../../shared/chart.ts";
import { measured } from "../../shared/measure.ts";
import { vocabulary } from "../../vocabulary.ts";

const id = { type: "string", required: true, description: "Unique in the list." } as const;

export const lineChart = {
  name: "LineChart",
  summary: "Figures over time, with limits, events and marked stretches.",
  props: {
    label: chartProps.label,
    series: {
      type: "items",
      required: true,
      part: "series",
      description:
        "What is measured, one entry for each thing. Their order gives them their colours, so an entry that has no data now stays in the list, with no points. The seventh and all after it look the same, as “Other”.",
      fields: {
        id,
        label: {
          type: "text",
          required: true,
          description: "What is measured, or where: “Frankfurt”.",
        },
        points: {
          type: "typed",
          required: true,
          typescript: "readonly { at: string; value: number | null }[]",
          description:
            "The values, each with its moment. `null` where nothing could be measured, which leaves a gap. Leaving the moment out draws a line across.",
        },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description:
            "For series that are conditions, such as requests by outcome. They then have the colours of the statuses. Give it to all series or to none.",
        },
      },
    },
    ...measured,
    figures: {
      type: "enum",
      values: {
        levels: "Each is a height of its own: a response time, a load. Drawn as lines.",
        amounts: "How much there is, counted from zero: memory in use. Drawn as areas.",
        parts:
          "Parts of a whole that can be added up: requests by outcome. Drawn as areas on top of each other.",
      },
      default: "levels",
      description: "What kind of figures they are, which decides how they may be drawn.",
    },
    start: {
      type: "string",
      description:
        "The moment at which the chart begins. Give it with `end` when a person chose the time: a chart of 24 hours is 24 hours wide, also when there are only three minutes of data. Left out, the first point.",
    },
    end: { type: "string", description: "The moment at which it ends. Left out, the last point." },
    min: {
      type: "number",
      description:
        "Where the scale begins, unless a value is lower. Left out, at zero. Set it only when zero says nothing, such as 99 for an uptime in percent.",
    },
    max: {
      type: "number",
      description:
        "Where the scale ends, unless a value is higher: 100 for a percentage, the size of a disk. Left out, above the highest value.",
    },
    limits: {
      type: "items",
      part: "limit",
      description: "Values that are not to be passed: a line across, with its name.",
      fields: {
        id,
        label: { type: "text", required: true, description: "What the limit is: “Alert”." },
        value: { type: "number", required: true, description: "The value." },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description:
            "In what condition the thing is beyond it. Left out for a goal or an average.",
        },
      },
    },
    events: {
      type: "items",
      part: "event",
      description: "What happened at a moment and may explain the figures.",
      fields: {
        id,
        label: { type: "text", required: true, description: "What happened: “Deployed v2.4”." },
        at: { type: "string", required: true, description: "The moment." },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description: "Whether it was good or bad news.",
        },
      },
    },
    stretches: {
      type: "items",
      part: "stretch",
      description: "What lasted for a time: an outage, a maintenance.",
      fields: {
        id,
        label: { type: "text", required: true, description: "What it was: “Maintenance”." },
        start: { type: "string", required: true, description: "The moment at which it began." },
        end: {
          type: "string",
          description: "The moment at which it ended. Left out while it goes on.",
        },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description: "In what condition the thing was meanwhile.",
        },
      },
    },
    description: chartProps.description,
    empty: chartProps.empty,
    busy: chartProps.busy,
    stale: chartProps.stale,
    error: chartProps.error,
    onRetry: chartProps.onRetry,
  },
  parts: {
    root: {
      description: "The chart with everything that belongs to it. A figure named by the label.",
    },
    ...chartParts,
    names: {
      description: "The line above the drawing, for the names of events and stretches.",
      in: "plot",
      when: [{ events: true }, { stretches: true }],
    },
    name: {
      description:
        "The name of a limit, an event or a stretch. Cut when the next one is too close, and left out when there is no room. The tooltip has the whole.",
      in: "plot",
      many: true,
      when: "there is a limit, an event or a stretch with room for its name",
    },
    drawing: {
      description: "The `svg` with everything that follows.",
      in: "plot",
      when: "there is something to show",
    },
    stretch: {
      description: "The ground of a stretch, behind the lines.",
      in: "drawing",
      many: true,
    },
    limit: { description: "The line of a limit.", in: "drawing", many: true },
    event: { description: "The line at the moment of an event.", in: "drawing", many: true },
    series: {
      description: "One series: its area, its line and its dots.",
      in: "drawing",
      many: true,
    },
    area: {
      description: "What lies under the line, down to zero or to the series below.",
      in: "series",
      many: true,
      when: "the series has a value, and the figures are amounts or parts",
    },
    line: {
      description: "The line of a series. Broken where nothing was measured.",
      in: "series",
      many: true,
      when: "the series has a value",
    },
    dot: {
      description:
        "The latest value, a value that stands alone between two gaps, and the value at the cursor.",
      in: "drawing",
      many: true,
      when: "the series has a value",
    },
    note: {
      description: "The name of an event or a stretch in the tooltip.",
      in: "document",
      many: true,
      when: "the cursor is at an event or in a stretch",
    },
  },
  states: chartStates,
  variables: {
    series: { ...chartVariables.series, on: ["series", "dot", "swatch", "mark"] },
    x: {
      description:
        "The place from the left, from 0 to 1 of the plot. A name in `names` begins there. The name of a limit has the same share of its own width before that place, so it ends there with 1.",
      on: ["moment", "name"],
    },
    y: {
      description: "The place from the top, from 0 to 1 of the drawing. On the name of a limit.",
      on: ["level", "name"],
    },
    room: {
      description: "The room until the next name, from 0 to 1 of the plot. On a name in `names`.",
      on: "name",
    },
  },
  leftToRight: true,
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    ...chartMessages,
    summary: {
      description: "What one series shows, read out as the description of the chart.",
      en: "{label}: lowest {low}, highest {high}, latest {latest}.",
      "zh-CN": "{label}：最低 {low}，最高 {high}，最新 {latest}。",
    },
    limit: {
      description: "A limit, read out with the description.",
      en: "{label} at {value}.",
      "zh-CN": "{label}：{value}。",
    },
    notes: {
      description: "Head of the column with events and stretches in the table.",
      en: "What happened",
      "zh-CN": "发生了什么",
    },
  },
} as const satisfies ComponentDefinition;

/** One series of a `LineChart`. */
export type LineChartSeries = Omit<PropsOf<typeof lineChart>["series"][number], "points"> & {
  readonly points: readonly { readonly at: string; readonly value: number | null }[];
};

export type LineChartProps = Omit<PropsOf<typeof lineChart>, "series"> & {
  readonly series: readonly LineChartSeries[];
};
