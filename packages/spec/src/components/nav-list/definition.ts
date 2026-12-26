import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const navList = {
  name: "NavList",
  summary: "A list of links to the parts of a product or of its settings, in groups.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What the links lead to, as a noun: “Product”, “Settings”. It is spoken, not shown, and tells the lists of a page apart.",
    },
    items: {
      type: "items",
      required: true,
      part: "entry",
      description: "The links, in the order in which they stand. Without any, there is no list.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "Tells the entry apart. `current` names it.",
        },
        label: {
          type: "text",
          required: true,
          description: "What the page is called, in the same words as its title.",
        },
        href: { type: "string", required: true, description: "The address of the page." },
        icon: {
          type: "icon",
          description:
            "What the page is about. Give one to every entry of the list or to none, and none twice.",
        },
        count: {
          type: "number",
          description:
            "How many are waiting there for a person: open alerts, unread messages. With 0 there is nothing to see. Leave it out where nobody ever has to act.",
        },
        group: {
          type: "text",
          description:
            "The heading that it stands under: “Infrastructure”. Entries with the same one stand together, where the first of them is. In the bar of an `AppShell` the heading is spoken, and one sees a gap.",
        },
      },
    },
    current: {
      type: "string",
      description:
        "The `id` of the entry that the person is at, also while they are on a page below it. Left out, they are somewhere else.",
    },
    collapsible: {
      type: "boolean",
      description:
        "A person can close the groups and open them. For more than about fifteen entries. At the start only the group of the current entry is open. In the bar of an `AppShell` it has no effect.",
    },
  },
  parts: {
    root: {
      description: "The whole list.",
      choices: {
        arrangement: {
          column: "The entries stand under each other.",
          row: "They stand beside each other, in the bar of an `AppShell`: the list is in its `areas`, and the window is wide.",
        },
      },
    },
    group: {
      description: "Holds the heading and the entries of one group.",
      many: true,
      when: "entries have a `group`",
      mayHide: "none of its entries has room in a row",
    },
    heading: {
      description: "Holds the name of the group.",
      in: "group",
      many: true,
      when: "entries have a `group`, and the `arrangement` is `column`",
    },
    toggle: {
      description: "Opens and closes the group. It fills the heading.",
      in: "heading",
      many: true,
      when: "entries have a `group`, and `collapsible` is given",
      interactive: "focus",
    },
    mark: {
      description: "Shows whether the group is open.",
      in: "toggle",
      many: true,
      when: "entries have a `group`, and `collapsible` is given",
    },
    list: {
      description: "Holds the entries of a group, or those without one.",
      many: true,
      mayHide: "none of its entries has room in a row",
    },
    entry: {
      description: "One link.",
      in: "list",
      many: true,
      interactive: "focus",
      mayHide: "it has no room in a row",
    },
    icon: {
      description:
        "Holds the icon. It is there and empty when only other entries have one, so that all words begin at the same place.",
      in: "entry",
      many: true,
      when: "one of the entries has an `icon`",
    },
    label: { description: "Holds the name.", in: "entry", many: true },
    count: {
      description: "Holds the count.",
      in: "entry",
      many: true,
      when: "the entry has a `count` that is not 0",
    },
    more: {
      description:
        "Holds the button at the end of a row, which opens the entries without room and says how many wait there.",
      when: "the `arrangement` is `row`, and not all entries have room beside each other",
    },
  },
  states: {
    current: {
      description: "The person is on this page or on one below it.",
      on: "entry",
      when: { current: true },
    },
    open: {
      description: "The entries of the group are shown.",
      on: "group",
      when: "`collapsible` is given, and the group has the current entry or was opened",
    },
  },
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    more: {
      description: "The button at the end of a row, and the list that it opens.",
      en: "More",
      "zh-CN": "更多",
    },
  },
} as const satisfies ComponentDefinition;

export interface NavListProps extends PropsOf<typeof navList> {}
