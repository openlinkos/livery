import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

const { baseline: _, ...align } = vocabulary.align.values;

export const stack = {
  name: "Stack",
  summary: "Puts things under each other.",
  props: {
    children: {
      type: "node",
      required: true,
      description:
        "The things, from top to bottom. What is left out by a condition leaves no gap behind.",
    },
    gap: {
      type: "enum",
      values: vocabulary.gap.values,
      default: "normal",
      description:
        "How closely the things belong together. Choose the word by that, not by how much room looks right.",
    },
    align: {
      type: "enum",
      values: align,
      default: "stretch",
      description:
        "Where things of different width meet. Anything but `stretch` also lets each be only as wide as it needs.",
    },
  },
  parts: {
    root: { description: "Holds the things. It has no look of its own." },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

export interface StackProps extends PropsOf<typeof stack> {}
