import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

const { none: _, section: __, ...gap } = vocabulary.gap.values;

export const grid = {
  name: "Grid",
  summary: "Puts things of one kind into columns of equal width.",
  props: {
    children: {
      type: "node",
      required: true,
      description:
        "Things of one kind, such as `Card`s or figures. They fill the first line before the second begins.",
    },
    columns: {
      type: "enum",
      values: {
        "2": "Large things: charts, long cards.",
        "3": "Cards with a name and a few facts.",
        "4": "Small cards, figures with a line under them.",
        "6": "Figures alone.",
      },
      default: "3",
      description:
        "The most that stand beside each other, by how much room each one needs. There are fewer when there is no room.",
    },
    gap: {
      type: "enum",
      values: gap,
      default: "wide",
      description:
        "How closely the things belong together. `wide` for things that stand for themselves.",
    },
  },
  parts: {
    root: { description: "Holds the things. It has no look of its own." },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

export interface GridProps extends PropsOf<typeof grid> {}
