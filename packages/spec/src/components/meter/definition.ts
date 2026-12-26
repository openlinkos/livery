import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { gaugeMessages, gaugeParts, gaugeProps, gaugeVariables } from "../../shared/gauge.ts";

export const meter = {
  name: "Meter",
  summary: "How much of a limit is used.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What is limited, as a noun: “Disk of db-primary”. No colon.",
    },
    value: {
      type: "number",
      required: true,
      nullable: true,
      description:
        "How much is used. It may be more than `max`, and is written as it is. `null` when it is not known.",
    },
    ...gaugeProps,
    description: {
      type: "text",
      description: "What else there is to know: “Starts again on March 1”.",
    },
    busy: {
      type: "boolean",
      description: "The figure is being loaded. An old one stays until the new one is there.",
    },
    stale: { type: "boolean", description: "The figure may be out of date." },
  },
  parts: {
    root: { description: "The whole meter, named by the label." },
    ...gaugeParts,
    fill: {
      description: "How much is used.",
      in: "track",
      when: "some of it is used",
    },
  },
  states: {
    busy: { description: "The figure is being loaded.", when: { busy: true } },
    stale: { description: "The figure may be out of date.", when: { stale: true } },
    empty: { description: "The figure is not known.", when: { value: false, busy: false } },
  },
  variables: gaugeVariables,
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    ...gaugeMessages,
    none: {
      description: "Instead of the figure when it is not known.",
      en: "not known",
      "zh-CN": "未知",
    },
    loading: {
      description: "Read instead of the figure while it is loaded for the first time.",
      en: "loading",
      "zh-CN": "加载中",
    },
    stale: {
      description: "Read after a figure that may be out of date.",
      en: "may be out of date",
      "zh-CN": "可能已过时",
    },
  },
} as const satisfies ComponentDefinition;

export interface MeterProps extends PropsOf<typeof meter> {}
