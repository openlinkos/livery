import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const skeleton = {
  name: "Skeleton",
  summary: "Keeps the place of what is still loading.",
  props: {
    shape: {
      type: "enum",
      values: {
        text: "Lines of a text.",
        rows: "Entries under each other: a list, a table, a timeline.",
        fields: "Fields with their labels: a form, a page of settings.",
        cards: "Cards beside each other, as in a `Grid`.",
        block: "One area: a chart, a picture, a map.",
      },
      default: "text",
      description: "What will stand here. The closer it is, the less the page moves.",
    },
    count: {
      type: "number",
      description:
        "How many lines, rows, fields, cards or areas. As many as are expected, and no more than fit into the window. Without this: 3 lines, 5 rows, 3 fields, 3 cards, 1 area.",
    },
    label: {
      type: "text",
      description:
        "What is loading: “Machines”. It is only read out. Give it when several things load at the same time.",
    },
  },
  parts: {
    root: { description: "Takes the place of the content. Appears after a short wait." },
    entry: { description: "One line, row, field, card or area.", many: true },
    bar: {
      description:
        "One piece of it: 1 in a line, in a card and in an area, 2 in a field (the label and the control), 3 in a row.",
      in: "entry",
      many: true,
    },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    loading: { description: "Read out.", en: "Loading", "zh-CN": "正在加载" },
    loadingThis: {
      description: "Read out when it is known what is loading.",
      en: "Loading: {label}",
      "zh-CN": "正在加载：{label}",
    },
  },
} as const satisfies ComponentDefinition;

export interface SkeletonProps extends PropsOf<typeof skeleton> {}
