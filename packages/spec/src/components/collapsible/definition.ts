import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const collapsible = {
  name: "Collapsible",
  summary: "Hides details behind a line that says what they are.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What is behind it, so that a person can decide without opening it: “Advanced settings”, “Full error message”. The same whether it is open or not.",
    },
    children: { type: "node", required: true, description: "The details." },
    open: {
      type: "boolean",
      controlled: true,
      description: "Whether the details are shown, when the project keeps it.",
    },
    defaultOpen: {
      type: "boolean",
      description: "Whether they are shown at first, when the component keeps it.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description:
        "A person opened or closed it, or the browser opened it because it found what the person searched for.",
    },
  },
  parts: {
    root: { description: "The line, and the details under it." },
    trigger: { description: "The line. A button.", interactive: "focus" },
    mark: { description: "Holds the icon that says whether it is open.", in: "trigger" },
    label: { description: "Holds the words.", in: "trigger" },
    content: {
      description:
        "Holds the details. Closed it is not shown but still there, so that what was typed is kept and sent, and the browser finds words in it.",
      mayHide: "it is closed",
    },
  },
  states: {
    open: {
      description: "The details are shown.",
      when: [{ open: true }, { defaultOpen: true }],
    },
  },
  ref: { part: "trigger", element: "HTMLButtonElement" },
} as const satisfies ComponentDefinition;

export interface CollapsibleProps extends PropsOf<typeof collapsible> {}
