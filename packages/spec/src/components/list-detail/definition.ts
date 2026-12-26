import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const listDetail = {
  name: "ListDetail",
  summary: "Keeps a list in view beside the entry that is picked in it.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What is picked: “Alert of depot-sync”. It is spoken, not shown: the detail begins with a title of its own.",
    },
    children: {
      type: "node",
      required: true,
      description:
        "The list: a `Table` with few columns that shows its `currentRow`, a `Tree`, with the filters above it.",
    },
    detail: {
      type: "node",
      description:
        "What there is to know and to decide about the entry that is picked. Left out while none is.",
    },
    empty: {
      type: "node",
      description:
        "What stands there while nothing is picked: an `EmptyState`, or a sentence. Left out, the list has all the room.",
    },
    listWidth: {
      type: "enum",
      values: {
        third: "One column: a name and a line about it.",
        half: "Two or three columns that one compares before one picks.",
      },
      default: "third",
      description: "How much of the width the list takes beside the detail.",
    },
    onClose: {
      type: "event",
      required: true,
      description:
        "Called when a person goes back to the list, in a window that has room for only one of the two. Take the `detail` away then.",
    },
  },
  parts: {
    root: {
      description:
        "Holds both beside each other. With less than 40rem of room it shows the detail instead of the list while something is picked.",
    },
    list: {
      description: "Holds the list. It stays in view while the detail scrolls.",
      mayHide: "the window is narrow and something is picked",
    },
    detail: {
      description: "Holds the entry that is picked.",
      when: { detail: true },
    },
    back: {
      description: "Holds the button that leads back to the list.",
      mayHide: "the list is in view",
      in: "detail",
      when: { detail: true },
    },
    nothing: {
      description: "Holds what stands there while nothing is picked.",
      when: "nothing is picked, and `empty` says something",
      mayHide: "the window is narrow, and the list takes all of it",
    },
  },
  states: {
    open: { description: "Something is picked.", when: { detail: true } },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    back: {
      description: "The button that leads back to the list.",
      en: "Back to the list",
      "zh-CN": "返回列表",
    },
  },
} as const satisfies ComponentDefinition;

export interface ListDetailProps extends PropsOf<typeof listDetail> {}
