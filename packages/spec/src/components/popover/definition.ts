import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const popover = {
  name: "Popover",
  summary: "Shows something about what was pressed, with controls in it.",
  props: {
    trigger: {
      type: "node",
      required: true,
      description: "The `Button` or `IconButton` that opens it, and beside which it stands.",
    },
    title: {
      type: "text",
      description:
        "What it is about. Leave it out when the words of the trigger say it, which then name it.",
    },
    children: {
      type: "node",
      required: true,
      description: "The main content: a few fields, facts or links.",
    },
    open: {
      type: "boolean",
      controlled: true,
      description:
        "Whether it is open, when the project keeps it, for example to close it after something was picked.",
    },
    defaultOpen: {
      type: "boolean",
      description: "It is open at the start, when it keeps that itself.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description:
        "Called when it wants to open or close: by its trigger, Escape, a press beside it, or the focus leaving it.",
    },
  },
  parts: {
    root: {
      description: "The surface beside the trigger. There while the popover is open.",
      family: "overlay",
    },
    title: { description: "Holds the title.", when: { title: true } },
    content: { description: "Holds the content." },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

export interface PopoverProps extends PropsOf<typeof popover> {}
