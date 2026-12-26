import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const time = {
  name: "Time",
  summary: "A moment, exact or as seen from now, in the reader's time zone.",
  props: {
    at: {
      type: "string",
      required: true,
      description:
        "The moment with its time zone, as computers write it: “2026-03-01T08:00:00Z”. Or a day: “2026-03-01”, which is the same day everywhere.",
    },
    format: {
      type: "enum",
      values: {
        relative:
          "As seen from now: “3 minutes ago”, “in 2 hours”, “yesterday”. It changes by itself. A week away and more it is the day. The exact moment is in a tooltip.",
        exact: "Day and time: “Mar 1, 2026, 9:00 AM”.",
        day: "The day alone: “Mar 1, 2026”.",
        time: "The time of day alone, where something beside it says the day: “9:00 AM”.",
      },
      default: "relative",
      description: "How the moment is written.",
    },
  },
  parts: {
    root: {
      description:
        "The moment, as an element `time`. It takes the focus when there is a tooltip to it.",
      interactive: "inline",
    },
  },
  states: {},
  ownWidth: true,
  ref: { part: "root", element: "HTMLTimeElement" },
} as const satisfies ComponentDefinition;

export interface TimeProps extends PropsOf<typeof time> {}
