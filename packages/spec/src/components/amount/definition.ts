import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { measured } from "../../shared/measure.ts";

export const amount = {
  name: "Amount",
  summary: "A figure with its unit in a line, a cell or a sentence: 47.3 GB, 214 ms, 99.94%.",
  props: {
    value: {
      type: "number",
      required: true,
      description: "The figure, as it was measured. It is not rounded or converted before.",
    },
    ...measured,
  },
  parts: {
    root: { description: "The figure with its unit. A line does not break between the two." },
    unit: { description: "Holds the unit.", when: "there is a unit", many: true },
  },
  states: {},
  ownWidth: true,
  ref: { part: "root", element: "HTMLSpanElement" },
} as const satisfies ComponentDefinition;

export interface AmountProps extends PropsOf<typeof amount> {}
