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

const withSeries = { series: true } as const;
const drawn = "there is something to show";
const names = 'there is something to show, with `axis="names"`';
const time = 'there is something to show, with `axis="time"`';

export const barChart = {
  name: "BarChart",
  summary: "Amounts beside each other or on top of each other.",
  props: {
    label: chartProps.label,
    items: {
      type: "items",
      required: true,
      part: "entry",
      description:
        "What is compared: machines, reasons, hours. They stand in the order given, so sort things, the largest first. Of time, give every interval in order, also those in which nothing happened.",
      fields: {
        id: { type: "string", required: true, description: "Unique in the list." },
        label: { type: "text", description: 'The name of the thing. With `axis="names"`.' },
        start: {
          type: "string",
          description:
            'The moment at which the interval begins, or the day: “2026-03-01”. With `axis="time"`.',
        },
        value: {
          type: "number",
          nullable: true,
          description:
            "The amount, when there is one to an entry. `null` when it is not known, which is not zero.",
        },
        values: {
          type: "typed",
          typescript: "Readonly<Record<string, number | null>>",
          description:
            "The amounts, when there are `series`: each under the `id` of its series. What is left out counts as nothing.",
        },
        href: {
          type: "string",
          description:
            "Where to see what the amount counts: the list of these runs, the page of this machine. The bar is then a link with its name and its amount, and so is the name in the table.",
        },
      },
    },
    axis: {
      type: "enum",
      values: {
        names:
          "Things with a name. They stand under each other, so that long names can be read, and every bar has its amount beside it.",
        time: "Intervals of time. They stand beside each other, with a scale at the side.",
      },
      default: "names",
      description: "What the entries are.",
    },
    series: {
      type: "items",
      part: "key",
      description:
        "What each entry is divided into, when there is more than one amount to it: people and agents, passed and failed. Their order gives them their colours. The seventh and all after it are one, as “Other”.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "Unique in the list, and the name under which `values` has the amount.",
        },
        label: { type: "text", required: true, description: "What the amounts are: “Agents”." },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description:
            "For series that are conditions, such as passed and failed. They then have the colours of the statuses. Give it to all series or to none.",
        },
      },
    },
    ...measured,
    figures: {
      type: "enum",
      values: {
        parts:
          "Parts of a whole that can be added up. The bars of an entry stand on top of each other, and their length is the sum.",
        amounts:
          "Amounts that are compared, such as sent and received. The bars of an entry stand beside each other.",
      },
      default: "parts",
      description:
        "What the amounts of one entry are to each other. It only matters with `series`.",
    },
    max: {
      type: "number",
      description:
        "Where the scale ends, unless an amount is larger. Give it so that two charts can be compared. Left out, the largest amount.",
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
    legend: { ...chartParts.legend, when: withSeries },
    key: { ...chartParts.key, when: withSeries },
    swatch: { ...chartParts.swatch, when: withSeries },
    scale: { ...chartParts.scale, when: time },
    level: { ...chartParts.level, when: time },
    times: { ...chartParts.times, when: time },
    moment: { ...chartParts.moment, when: time },
    grid: { ...chartParts.grid, when: time },
    unit: {
      ...chartParts.unit,
      when: '`unit` is given, with `measure="number"` and `axis="time"`',
    },
    entry: {
      description: "One entry, and the room that a pointer can hit to read it.",
      in: "plot",
      many: true,
    },
    link: {
      description:
        "Leads to what an entry counts. It has no words of its own and lies over all of the entry, before `name` and `track` in the document.",
      in: "entry",
      many: true,
      interactive: "focus",
      when: "the entry has an `href`",
    },
    name: {
      description: "The name of an entry, before its bars.",
      in: "entry",
      family: "axis",
      many: true,
      when: names,
    },
    track: {
      description:
        "The room in which bars grow. One to an entry, or one to each of its series when they stand beside each other.",
      in: "entry",
      many: true,
      when: drawn,
    },
    bar: {
      description: "One amount.",
      in: "track",
      many: true,
      when: "the entry has an amount that is not zero",
    },
    amount: {
      description: "The amount in figures, after the track. Of parts it is the sum.",
      in: "entry",
      family: "axis",
      many: true,
      when: names,
    },
  },
  states: chartStates,
  variables: {
    ...chartVariables,
    series: { ...chartVariables.series, on: ["bar", "swatch", "mark"] },
    from: {
      description: "Where it begins, at the lower end, from 0 to 1 of the track.",
      on: "bar",
    },
    to: { description: "Where it ends, from 0 to 1 of the track.", on: "bar" },
    way: {
      description:
        "`-1` for an amount below zero, otherwise `1`. Used with `scale`, it turns the bar around, so that its round end points away from zero.",
      on: "bar",
    },
    tracks: {
      description: "How many tracks it has, for the name to stand beside all of them.",
      on: "entry",
    },
  },
  leftToRight: { axis: "time" },
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    ...chartMessages,
    summary: {
      description: "What the chart shows, read out as its description.",
      en: "Highest: {highest}, {high}. Lowest: {lowest}, {low}.",
      "zh-CN": "最高：{highest}，{high}。最低：{lowest}，{low}。",
    },
    name: {
      description: "Head of the first column of the table, for things with a name.",
      en: "Name",
      "zh-CN": "名称",
    },
    amount: {
      description: "Head of the second column when there is one amount to an entry.",
      en: "Amount",
      "zh-CN": "数量",
    },
    total: {
      description: "The sum of the parts, in the table and the tooltip.",
      en: "Total",
      "zh-CN": "合计",
    },
  },
} as const satisfies ComponentDefinition;

interface Amounts {
  readonly id: string;
  /** When there is one amount to an entry. */
  readonly value?: number | null | undefined;
  /** When there are `series`: under the `id` of each. */
  readonly values?: Readonly<Record<string, number | null>> | undefined;
  /** Where to see what the amount counts. */
  readonly href?: string | undefined;
}

/** One entry of a `BarChart`: a thing with a name, or an interval of time. */
export type BarChartItem = Amounts &
  (
    | { readonly label: string; readonly start?: undefined }
    | { readonly label?: undefined; readonly start: string }
  );

export type BarChartProps = Omit<PropsOf<typeof barChart>, "axis" | "items"> &
  (
    | {
        readonly axis?: "names" | undefined;
        readonly items: readonly Extract<BarChartItem, { readonly label: string }>[];
      }
    | {
        readonly axis: "time";
        readonly items: readonly Extract<BarChartItem, { readonly start: string }>[];
      }
  );
