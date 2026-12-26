import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

const { neutral, danger } = vocabulary.intent.values;

export const menu = {
  name: "Menu",
  summary: "A list of actions behind a button.",
  props: {
    trigger: {
      type: "node",
      required: true,
      description:
        "The `Button` or `IconButton` that opens it, and beside which it stands. It names the menu, so it says of what: “More actions for api-gateway”.",
    },
    items: {
      type: "items",
      part: "entry",
      required: true,
      description: "The actions, those that are needed most first and `danger` last.",
      fields: {
        id: { type: "string", required: true, description: "Unique in the list." },
        label: {
          type: "text",
          required: true,
          description: "What it does, as a verb: “Restart”. A page is named: “Settings”.",
        },
        icon: {
          type: "icon",
          description: "Shown before the label. For all of a group, or for none.",
        },
        description: {
          type: "text",
          description: "One line under the label: what it means, or why it is `disabled`.",
        },
        intent: {
          type: "enum",
          values: { neutral, danger },
          default: "neutral",
          description: "What pressing it means.",
        },
        toggle: {
          type: "enum",
          values: {
            on: "It turns something on and off, and it is on.",
            off: "It turns something on and off, and it is off.",
          },
          description:
            "For an entry that turns something on and off. The menu then stays open. The label stays the same in both.",
        },
        disabled: {
          type: "boolean",
          description:
            "It is not available now. It can still be read. Say why in `description`. Leave out what is never available here.",
        },
        shortcut: {
          type: "string",
          description:
            "The keys that do the same anywhere on the page, joined by `+`: `mod+d`. `mod` is the command key on a Mac and Ctrl elsewhere. The project listens to them, the menu only shows them.",
        },
        group: {
          type: "text",
          description:
            "The heading that it stands under: “Export”. Entries with the same one stand together, where the first of them is.",
        },
        href: { type: "string", description: "The address it leads to. It is then a link." },
        onPress: {
          type: "event",
          description: "Called when it is pressed by pointer, keyboard or assistive technology.",
        },
      },
    },
    open: {
      type: "boolean",
      controlled: true,
      description: "Whether it is open, when the project keeps it. Rarely needed.",
    },
    defaultOpen: {
      type: "boolean",
      description: "It is open at the start, when it keeps that itself.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description: "Called when it wants to open or close, for example to load the entries.",
    },
  },
  parts: {
    root: {
      description: "The surface beside the trigger. There while the menu is open.",
      family: "overlay",
    },
    group: {
      description: "Holds the entries with the same `group`, or neighbours without one.",
      many: true,
      when: { items: true },
    },
    heading: {
      description: "Shows the `group`.",
      in: "group",
      many: true,
      when: "the entries have a `group`",
    },
    entry: {
      description: "One action.",
      in: "group",
      many: true,
      family: "option",
      interactive: "focus",
    },
    check: {
      description: "Shows whether it is on. It keeps its room while it is off.",
      in: "entry",
      many: true,
      when: "the entry has a `toggle`",
    },
    icon: {
      description: "Holds the icon.",
      in: "entry",
      many: true,
      when: "the entry has an `icon`",
    },
    words: { description: "Holds the label and the description.", in: "entry", many: true },
    label: { description: "Holds the label.", in: "words", many: true },
    description: {
      description: "Holds the description.",
      in: "words",
      many: true,
      when: "the entry has a `description`",
    },
    shortcut: {
      description: "Shows the keys.",
      in: "entry",
      many: true,
      when: "the entry has a `shortcut`",
    },
    empty: {
      description: "Says that there is nothing to choose from.",
      when: { items: false },
    },
  },
  states: {
    highlighted: {
      description: "Would be pressed with Enter.",
      on: "entry",
      when: "the arrow keys or the pointer have reached it",
    },
    disabled: {
      description: "It is not available now.",
      on: "entry",
      when: "the entry is `disabled`",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    nothing: {
      description: "Shown in place of the entries when there are none.",
      en: "No actions",
      "zh-CN": "没有可用的操作",
    },
  },
} as const satisfies ComponentDefinition;

export interface MenuProps extends PropsOf<typeof menu> {}
