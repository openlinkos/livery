import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

const { none: _, tight: __, close: ___, ...gap } = vocabulary.gap.values;

export const split = {
  name: "Split",
  summary: "Puts a main part and a side part beside each other.",
  props: {
    children: {
      type: "node",
      required: true,
      description: "The main part: what a person came for.",
    },
    side: {
      type: "node",
      required: true,
      description:
        "The side part: what helps with the main part, such as facts, a menu or filters. Without room for both it stands above the main part when it is at the start, and under it otherwise.",
    },
    sidePosition: {
      type: "enum",
      values: {
        start: "Before the main part: a person picks there what the main part shows.",
        end: "After the main part: it says more about what the main part shows.",
      },
      default: "end",
      description: "Where the side part stands.",
    },
    sideWidth: {
      type: "enum",
      values: {
        quarter: "A menu, a few short facts.",
        third: "Facts, a list, a form with one column.",
        half: "Both parts matter the same: two texts to compare.",
      },
      default: "third",
      description:
        "How much of the width the side part takes. It takes more when it would become too narrow to read.",
    },
    gap: {
      type: "enum",
      values: gap,
      default: "wide",
      description: "How closely the two parts belong together.",
    },
  },
  parts: {
    root: { description: "Holds both parts. It has no look of its own." },
    main: { description: "Holds the main part, one thing under the other." },
    side: { description: "Holds the side part, one thing under the other." },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

export interface SplitProps extends PropsOf<typeof split> {}
