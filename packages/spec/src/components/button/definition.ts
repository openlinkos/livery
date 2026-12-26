import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const button = {
  name: "Button",
  summary: "Does something when pressed, or leads to a page when it has an address.",
  props: {
    children: {
      type: "node",
      required: true,
      description: "What it does, as a verb with its object: “Delete machine”, not “OK”.",
    },
    intent: {
      type: "enum",
      values: vocabulary.intent.values,
      default: "neutral",
      description: "What pressing it means.",
    },
    emphasis: {
      type: "enum",
      values: vocabulary.emphasis.values,
      default: "normal",
      description: "How much it may call for attention.",
    },
    icon: {
      type: "icon",
      description: "An icon before the words. Only where it helps to tell buttons apart.",
    },
    disabled: {
      type: "boolean",
      description:
        "The action is not available, and the button cannot be focused. Say why beside it.",
    },
    busy: {
      type: "boolean",
      description: "The action is under way. The button keeps the focus and ignores presses.",
    },
    submit: {
      type: "boolean",
      description: "Pressing it sends the form it stands in. Without this it never does.",
    },
    href: {
      type: "string",
      description:
        "The address it leads to. It is then a link that looks like a button, and can be opened in a new tab.",
    },
    onPress: {
      type: "event",
      description: "Called when it is pressed by pointer, keyboard or assistive technology.",
    },
  },
  parts: {
    root: { description: "The button itself.", interactive: "focus" },
    icon: {
      description: "Holds the icon. Gives its place to the indicator.",
      when: { icon: true, busy: false },
    },
    indicator: {
      description: "Shows that the action is under way. Understood when it stands still.",
      when: { busy: true },
    },
    label: { description: "Holds the words." },
  },
  states: {
    disabled: { description: "The action is not available.", when: { disabled: true } },
    busy: { description: "The action is under way.", when: { busy: true } },
    open: {
      description: "What it opens is there: a menu, a popover.",
      when: "it is the `trigger` of something that is open",
    },
  },
  ownWidth: true,
  ref: { part: "root", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface ButtonProps extends PropsOf<typeof button> {}
