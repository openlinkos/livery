import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { measured } from "../../shared/measure.ts";
import { statusMessages } from "../../shared/status-messages.ts";
import { vocabulary } from "../../vocabulary.ts";

export const stat = {
  name: "Stat",
  summary: "One figure with its unit and what to compare it with.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What the figure is, as a noun: “Average response”. No colon.",
    },
    value: {
      type: "number",
      required: true,
      nullable: true,
      description: "The figure. `null` when it is not known.",
    },
    reference: {
      type: "text",
      required: true,
      description:
        "What makes the figure mean something: the time it covers, the limit, or what it was before. “Last 24 hours”, “of 500 GB”, “than last week”.",
    },
    ...measured,
    previous: {
      type: "number",
      description:
        "The same figure before, when there is one to compare with. The component says by how much it changed. `reference` then says when that was.",
    },
    status: {
      type: "enum",
      values: vocabulary.status.values,
      description:
        "Only when the figure itself is good or bad news. Leave it out for a figure that is just a figure: a rise is not good or bad by itself.",
    },
    trend: {
      type: "typed",
      typescript: "readonly (number | null)[]",
      description:
        "How the figure got there: its values at equal distances, the oldest first. `null` where nothing was measured.",
    },
    href: { type: "string", description: "Where the details are. The label leads there." },
    busy: {
      type: "boolean",
      description: "The figure is being loaded. An old one stays until the new one is there.",
    },
    stale: { type: "boolean", description: "The figure may be out of date." },
  },
  parts: {
    root: { description: "The whole tile. A group named by the label." },
    label: { description: "Holds the label." },
    figure: {
      description:
        "Holds the figure with its unit, or a dash when it is not known. While a first one is loaded, a skeleton as high as the figure will be.",
    },
    mark: {
      description: "Holds the icon of the status, before the figure.",
      in: "figure",
      when: { status: true, value: true },
    },
    unit: {
      description: "Holds the unit, before or after the number as the language has it.",
      in: "figure",
      when: "the measure has a unit, or `unit` is given",
    },
    change: {
      description: "Says by how much the figure changed: an arrow and an amount.",
      when: { previous: true, value: true },
    },
    reference: { description: "Holds the reference." },
    trend: { description: "Holds the sparkline.", when: { trend: true } },
  },
  states: {
    busy: { description: "The figure is being loaded.", when: { busy: true } },
    stale: { description: "The figure may be out of date.", when: { stale: true } },
    empty: { description: "The figure is not known.", when: { value: false, busy: false } },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    none: {
      description: "Read instead of the dash when the figure is not known.",
      en: "not known",
      "zh-CN": "未知",
    },
    up: {
      description: "Read for a figure that rose.",
      en: "{change} more",
      "zh-CN": "上升 {change}",
    },
    down: {
      description: "Read for a figure that fell.",
      en: "{change} less",
      "zh-CN": "下降 {change}",
    },
    same: {
      description: "For a figure that did not change.",
      en: "No change",
      "zh-CN": "没有变化",
    },
    points: {
      description: "The change of a percentage, which is not a percentage of it.",
      en: "{change} points",
      "zh-CN": "{change} 个百分点",
    },
    stale: {
      description: "Read after a figure that may be out of date.",
      en: "may be out of date",
      "zh-CN": "可能已过时",
    },
    ...statusMessages,
  },
} as const satisfies ComponentDefinition;

export type StatProps = Omit<PropsOf<typeof stat>, "trend"> & {
  readonly trend?: readonly (number | null)[] | undefined;
};
