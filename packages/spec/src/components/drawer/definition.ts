import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

const { narrow, regular, wide } = vocabulary.width.values;

export const drawer = {
  name: "Drawer",
  summary: "Shows one thing beside the list it was picked from.",
  props: {
    title: {
      type: "text",
      required: true,
      description:
        "The name of the thing: “api-gateway”. When it changes while the drawer is open, it is announced.",
    },
    description: {
      type: "node",
      description: "One line under the title that tells this thing from its neighbours.",
    },
    children: {
      type: "node",
      required: true,
      description: "The main content: the facts of the thing, or a form to change it.",
    },
    actions: {
      type: "node",
      description:
        "What can be done with the thing, the main action first: `Button`. One with `submit` sends the form that stands in the drawer.",
    },
    trigger: {
      type: "node",
      description:
        "The `Button` or `IconButton` that opens it. Leave it out when an entry of a list opens it, and give `open`.",
    },
    open: {
      type: "boolean",
      controlled: true,
      description: "Whether it is open, when the project keeps it. With a list it does.",
    },
    defaultOpen: {
      type: "boolean",
      description: "It is open at the start, when it keeps that itself.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description:
        "Called when it wants to open or close: by its trigger, Escape, the button that closes it, or a swipe to the edge.",
    },
    width: {
      type: "enum",
      values: { narrow, regular, wide },
      default: "narrow",
      description: "How much room the content needs.",
    },
    changed: {
      type: "boolean",
      description:
        "Something was entered that closing would lose. It then asks before it closes. It knows that by itself of the fields with a `name` in a form in it. Set it for what the project keeps itself.",
    },
  },
  parts: {
    root: {
      description:
        "The surface at the end of the window, over the page. There while the drawer is open.",
      family: "dialog",
    },
    title: { description: "Holds the title." },
    description: { description: "Holds the description.", when: { description: true } },
    close: { description: "Holds the button that closes it." },
    content: { description: "Holds the content, and scrolls when there is more than fits." },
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

export interface DrawerProps extends PropsOf<typeof drawer> {}
