import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

const { section: _, ...gap } = vocabulary.gap.values;
const { stretch: __, ...align } = vocabulary.align.values;

export const inline = {
  name: "Inline",
  summary: "Puts things beside each other and wraps when there is no room.",
  props: {
    children: {
      type: "node",
      required: true,
      description:
        "The things, in the direction of the text. What is left out by a condition leaves no gap behind.",
    },
    gap: {
      type: "enum",
      values: gap,
      default: "close",
      description:
        "How closely the things belong together. It is also the distance between the lines when they wrap.",
    },
    align: {
      type: "enum",
      values: align,
      default: "center",
      description:
        "Where things of different height meet. `baseline` for texts of different size, `start` when one of them can have several lines.",
    },
    distribute: {
      type: "enum",
      values: {
        start: "After them: they stand at the start.",
        end: "Before them: they stand at the end, as the buttons of a dialog do.",
        between:
          "Between them: the first stands at the start, the last at the end. For two things that say different things about the same.",
      },
      default: "start",
      description: "Where the room goes that is left over.",
    },
  },
  parts: {
    root: { description: "Holds the things. It has no look of its own." },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

export interface InlineProps extends PropsOf<typeof inline> {}
