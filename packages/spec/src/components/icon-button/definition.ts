import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const iconButton = {
  name: "IconButton",
  summary: "A button that shows only an icon and is named by its label.",
  props: {
    icon: {
      type: "icon",
      required: true,
      description: "What it does, as an icon that people know without reading.",
    },
    label: {
      type: "text",
      required: true,
      description:
        "What it does, in words, with its object: “Delete api-gateway”. It is spoken, and shown when a person points at the button or focuses it.",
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
      default: "quiet",
      description: "How much it may call for attention.",
    },
    toggle: {
      type: "enum",
      withoutColor: true,
      values: {
        on: "It turns something on and off, and it is on.",
        off: "It turns something on and off, and it is off.",
      },
      description:
        "For a button that turns something on and off. Leave it out for any other. The label stays the same in both.",
    },
    count: {
      type: "number",
      description:
        "How many wait behind it for a person: unread notifications, set filters. Left out or 0, there is nothing to see.",
    },
    disabled: {
      type: "boolean",
      description: "The action is not available, and the button cannot be focused.",
    },
    busy: {
      type: "boolean",
      description: "The action is under way. The button keeps the focus and ignores presses.",
    },
    href: {
      type: "string",
      description: "The address it leads to. It is then a link that looks like a button.",
    },
    onPress: {
      type: "event",
      description: "Called when it is pressed by pointer, keyboard or assistive technology.",
    },
  },
  parts: {
    root: { description: "The button itself.", interactive: "focus" },
    icon: {
      description: "Holds the icon. Gone while the indicator is there.",
      when: { busy: false },
    },
    indicator: {
      description: "Shows that the action is under way. Understood when it stands still.",
      when: { busy: true },
    },
    count: {
      description:
        "How many wait behind it. From 100 on it says “99+”, and the name has the number.",
      when: "`count` is more than 0",
    },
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
  messages: {
    counted: {
      description: "The name of the button when something waits behind it.",
      en: "{label}: {count}",
      "zh-CN": "{label}：{count}",
    },
  },
} as const satisfies ComponentDefinition;

export interface IconButtonProps extends PropsOf<typeof iconButton> {}
