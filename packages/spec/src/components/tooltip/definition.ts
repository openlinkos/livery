import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const tooltip = {
  name: "Tooltip",
  summary: "Names or explains something in a few words when it is pointed at or focused.",
  props: {
    children: {
      type: "node",
      required: true,
      description:
        "What it explains: a `Button` or a `Link`, or words. Words can then be focused, so that the keyboard reaches the explanation.",
    },
    text: {
      type: "text",
      required: true,
      description: "The explanation, at most one sentence. Nothing that a person needs to go on.",
    },
  },
  parts: {
    root: {
      description: "Shows the explanation.",
      family: "tip",
      when: "a person points at what it explains for a moment, or moves the focus to it",
    },
    target: {
      description: "Holds the words that are explained. A `Button` or a `Link` stands for itself.",
      in: "document",
      when: "`children` is words, and not a `Button` or a `Link`",
      interactive: "inline",
    },
  },
  states: {},
  ref: { part: "target", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface TooltipProps extends PropsOf<typeof tooltip> {}
