import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { measured } from "../../shared/measure.ts";
import { vocabulary } from "../../vocabulary.ts";

export const sparkline = {
  name: "Sparkline",
  summary: "The course of a figure, small, in a tile or a row.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What it shows, as a noun, with the object in a row: “Load of api-gateway”. It is spoken, not shown.",
    },
    values: {
      type: "typed",
      required: true,
      typescript: "readonly (number | null)[]",
      description:
        "The values at equal distances, the oldest first. `null` where nothing was measured, which leaves a gap.",
    },
    ...measured,
    measure: {
      ...measured.measure,
      alike: "No figure stands in the drawing. What is read has them.",
    },
    status: {
      type: "enum",
      values: vocabulary.status.values,
      description:
        "Only when the course itself is good or bad news. Say it in words beside it as well.",
    },
  },
  parts: {
    root: { description: "The drawing. An image named by the label and what it shows." },
    area: {
      description: "What lies between the line and the lowest edge. Take it away or fill it.",
      when: "at least one value is a number",
    },
    line: { description: "The course.", when: "at least one value is a number" },
    dot: {
      description: "The last value, and a value that stands alone between two gaps.",
      when: "at least one value is a number",
    },
  },
  states: {
    empty: { description: "Nothing was measured.", when: "no value is a number" },
  },
  leftToRight: true,
  ref: { part: "root", element: "SVGSVGElement" },
  messages: {
    summary: {
      description: "What it shows, read after the label.",
      en: "{label}: from {first} to {last}, lowest {low}, highest {high}",
      "zh-CN": "{label}：从 {first} 到 {last}，最低 {low}，最高 {high}",
    },
    nothing: {
      description: "Read when nothing was measured.",
      en: "{label}: no data",
      "zh-CN": "{label}：没有数据",
    },
  },
} as const satisfies ComponentDefinition;

export type SparklineProps = Omit<PropsOf<typeof sparkline>, "values"> & {
  readonly values: readonly (number | null)[];
};
