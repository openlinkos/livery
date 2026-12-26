import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { gaugeMessages, gaugeParts, gaugeProps, gaugeVariables } from "../../shared/gauge.ts";

export const progress = {
  name: "Progress",
  summary: "How far some work is.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "The work, as a person would name it: “Backup of db-primary”. No colon.",
    },
    value: {
      type: "number",
      required: true,
      nullable: true,
      description:
        "How much is done. `null` while it is not known how much there is to do, such as when files are still being counted.",
    },
    ...gaugeProps,
    description: {
      type: "text",
      description: "The step it is at, or what is left: “Copying tables”, “About 2 minutes left”.",
    },
  },
  parts: {
    root: { description: "The whole of it, named by the label." },
    ...gaugeParts,
    value: { description: "How much is done, and of how much. In words while it is not known." },
    fill: {
      description: "How much is done.",
      in: "track",
      when: "some of it is done, or it is not known how much",
    },
  },
  states: {
    indeterminate: {
      description: "It is not known how much there is to do.",
      when: { value: false },
    },
  },
  variables: gaugeVariables,
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    ...gaugeMessages,
    indeterminate: {
      description: "Instead of the figure while it is not known how much there is to do.",
      en: "Under way",
      "zh-CN": "进行中",
    },
  },
} as const satisfies ComponentDefinition;

export interface ProgressProps extends PropsOf<typeof progress> {}
