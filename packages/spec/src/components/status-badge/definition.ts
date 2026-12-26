import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const statusBadge = {
  name: "StatusBadge",
  summary: "Says in what condition something is, in a word and a mark.",
  props: {
    status: {
      type: "enum",
      values: vocabulary.status.values,
      required: true,
      description: "How good or bad it is. Decides the mark and the colour.",
    },
    label: {
      type: "text",
      required: true,
      description:
        "The condition, in one to three words that people use for this kind of thing: “Up”, “Paused”, “Expires in 3 days”.",
    },
  },
  parts: {
    root: { description: "The mark and the words." },
    mark: { description: "Holds the icon of the status. Every status has one of its own shape." },
    label: { description: "Holds the words." },
  },
  states: {},
  ownWidth: true,
  ref: { part: "root", element: "HTMLSpanElement" },
} as const satisfies ComponentDefinition;

export interface StatusBadgeProps extends PropsOf<typeof statusBadge> {}
