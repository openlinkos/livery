import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const dialog = {
  name: "Dialog",
  summary: "Asks for something that has to be settled before going on.",
  props: {
    title: {
      type: "text",
      required: true,
      description:
        "What is to be settled, in the words of the button that opens it: “Add a machine”.",
    },
    description: {
      type: "node",
      description:
        "One or two sentences under the title that a person needs before they answer. Read out when it opens.",
    },
    children: {
      type: "node",
      description:
        "The main content: a form, fields, facts. Leave it out when the title and the description say it all.",
    },
    actions: {
      type: "node",
      description:
        "The buttons that settle it, the main one first, then the way out: `Button`. One with `submit` sends the form that stands in the dialog.",
    },
    trigger: {
      type: "node",
      description:
        "The `Button` or `IconButton` that opens it. Leave it out when something else opens it, and give `open`.",
    },
    open: {
      type: "boolean",
      controlled: true,
      description:
        "Whether it is open, when the project keeps it. A project that has `actions` does.",
    },
    defaultOpen: {
      type: "boolean",
      description: "It is open at the start, when it keeps that itself.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description:
        "Called when it wants to open or close: by its trigger, Escape, the button that closes it, or a press beside it.",
    },
    width: {
      type: "enum",
      values: vocabulary.width.values,
      default: "narrow",
      description: "How much room the content needs.",
    },
    changed: {
      type: "boolean",
      description:
        "Something was entered that closing would lose. It then asks before it closes. It knows that by itself of the fields with a `name` in a form in it. Set it for what the project keeps itself.",
    },
    shownOnce: {
      type: "boolean",
      description:
        "What it shows cannot be shown again, such as a new key. A press beside it then does not close it.",
    },
  },
  parts: {
    root: {
      description: "The surface above the page. There while the dialog is open.",
      family: "dialog",
    },
    scrim: { description: "Covers the page behind it.", in: "document" },
    title: { description: "Holds the title." },
    description: { description: "Holds the description.", when: { description: true } },
    close: { description: "Holds the button that closes it." },
    content: {
      description: "Holds the content, and scrolls when there is more than fits.",
      when: { children: true },
    },
    actions: { description: "Holds the buttons. Stays in view.", when: { actions: true } },
  },
  states: {
    overflowing: {
      description: "There is more content than fits, and it scrolls.",
      on: "content",
      when: "the content is higher than the room there is",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    close: { description: "The name of the button that closes it.", en: "Close", "zh-CN": "关闭" },
  },
} as const satisfies ComponentDefinition;

export interface DialogProps extends PropsOf<typeof dialog> {}
