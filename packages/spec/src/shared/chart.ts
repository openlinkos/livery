import type {
  MessageDefinition,
  PartDefinition,
  PropDefinition,
  VariableDefinition,
} from "../definition.ts";

/** What `LineChart` and `BarChart` have in common, so that a person learns one chart and not two. */
export const chartProps = {
  label: {
    type: "text",
    required: true,
    description:
      "What the chart shows, as a noun: “Response time”. It is spoken, not shown, because the title of the section or card around it says the same.",
  },
  description: {
    type: "text",
    description:
      "What the chart says, in one sentence, for people who do not see it: “Steady at 400 ms, except for ten minutes at noon”. Left out, the component reads out the lowest and the highest figures.",
  },
  empty: {
    type: "node",
    description:
      "Why there is nothing to show, when there is nothing: “The first check runs in a minute.” Left out, “No data in this time”.",
  },
  busy: {
    type: "boolean",
    description:
      "The figures are being loaded. Keep giving the old ones until the new ones are there. Without any, the place is kept.",
  },
  stale: { type: "boolean", description: "The figures may be out of date." },
  error: {
    type: "text",
    description:
      "Why the figures could not be loaded, and what to do about it. Figures that are given as well stay below it.",
  },
  onRetry: {
    type: "event",
    description: "Called when a person asks to load again. Without it there is no button for it.",
  },
} as const satisfies Record<string, PropDefinition>;

const hovering = "a person points into the plot, or moves through it with the keyboard";

/** The parts around the plot, and those that are there while a value is read. */
export const chartParts = {
  head: {
    description: "The line above the plot: what the scale counts, the legend, the button.",
    when: "there is something to show",
  },
  unit: {
    description:
      "What the numbers of the scale count. The units of the other measures stand at each number.",
    in: "head",
    family: "axis",
    when: '`unit` is given, with `measure="number"`, and there is a scale',
  },
  legend: {
    description: "Says what each colour stands for.",
    in: "head",
    family: "legend",
    when: "there are at least two series",
  },
  key: {
    description: "One entry of the legend: the swatch and the name of a series.",
    in: "legend",
    many: true,
    when: "there are at least two series",
  },
  swatch: {
    description: "Shows how the series looks.",
    in: "key",
    many: true,
    when: "there are at least two series",
  },
  frame: {
    description: "The plot with its scales.",
    mayHide: "the table is shown instead",
    when: "there is something to show",
  },
  scale: {
    description: "The scale of the values.",
    in: "frame",
    family: "axis",
    when: "values are read from a scale, and not written beside their bars",
  },
  level: {
    description: "One figure of the scale.",
    in: "scale",
    many: true,
    when: "values are read from a scale, and not written beside their bars",
  },
  times: {
    description: "The scale of time.",
    in: "frame",
    family: "axis",
    when: "there is something to show over time",
  },
  moment: {
    description: "One moment of the scale of time.",
    in: "times",
    many: true,
    when: "there is something to show over time",
  },
  plot: {
    description:
      "Where the figures are drawn. Takes the focus, and reads one moment or entry after the other.",
    in: "frame",
    interactive: "focus",
    when: "there is something to show",
  },
  grid: {
    description: "The lines at the figures of the scale.",
    in: "plot",
    when: "values are read from a scale, and not written beside their bars",
  },
  cursor: {
    description: "Marks the moment or the entry that is being read.",
    in: "plot",
    when: hovering,
  },
  tooltip: {
    description: "The card with the values at the cursor.",
    in: "document",
    family: "reading",
    when: hovering,
  },
  heading: {
    description: "The moment or the entry that the values belong to.",
    in: "document",
    when: hovering,
  },
  reading: {
    description: "One value with the name of its series.",
    in: "document",
    many: true,
    when: hovering,
  },
  mark: {
    description: "Shows how the series of a value looks.",
    in: "document",
    many: true,
    when: `${hovering}, and there are at least two series`,
  },
  value: { description: "The value itself.", in: "document", many: true, when: hovering },
  table: {
    description: "The values as a table, in the place of the plot. It scrolls in itself.",
    interactive: "focus",
    when: "a person asked for the table",
  },
  column: {
    description: "The head of a column of the table.",
    in: "table",
    many: true,
    when: "a person asked for the table",
  },
  row: {
    description: "One moment or entry in the table.",
    in: "table",
    many: true,
    when: "a person asked for the table",
  },
  cell: {
    description: "One value in the table.",
    in: "row",
    many: true,
    when: "a person asked for the table",
  },
} as const satisfies Record<string, PartDefinition>;

/** Where things are in a plot, for the two scales, and the colours. */
export const chartVariables = {
  series: {
    description: "The colour of the series: that of its place in the list, or of its status.",
    on: ["swatch", "mark"],
  },
  x: { description: "The place from the left, from 0 to 1 of the plot.", on: "moment" },
  y: { description: "The place from the top, from 0 to 1 of the drawing.", on: "level" },
} as const satisfies Record<string, VariableDefinition>;

export const chartStates = {
  busy: { description: "The figures are being loaded.", when: { busy: true } },
  stale: { description: "The figures may be out of date.", when: { stale: true } },
  empty: { description: "There is no figure to show.", when: "no value is a number" },
  numeric: [
    {
      description: "Below it stand figures.",
      on: "column",
      when: "it is the head of a series or a sum",
    },
    { description: "It holds a figure.", on: "cell", when: "it belongs to a series or a sum" },
  ],
} as const;

export const chartMessages = {
  table: {
    description: "The button that shows the values as a table, and the plot again.",
    en: "Show the values as a table",
    "zh-CN": "以表格显示数值",
  },
  other: {
    description: "The seventh series and all after it, in the legend and the tooltip.",
    en: "Other",
    "zh-CN": "其他",
  },
  nothing: {
    description: "In the place of the figures when there are none, and `empty` is left out.",
    en: "No data in this time",
    "zh-CN": "这段时间没有数据",
  },
  none: {
    description: "Instead of a value where nothing was measured.",
    en: "no data",
    "zh-CN": "无数据",
  },
  reading: {
    description: "One value with the name of its series, read out at the cursor.",
    en: "{label}: {value}",
    "zh-CN": "{label}：{value}",
  },
  stale: {
    description: "Read out with the description when the figures may be out of date.",
    en: "The figures may be out of date.",
    "zh-CN": "数据可能已过时。",
  },
  time: {
    description: "Head of the first column of the table, for moments and intervals.",
    en: "Time",
    "zh-CN": "时间",
  },
} as const satisfies Record<string, MessageDefinition>;
