import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const bulkBar = {
  name: "BulkBar",
  summary: "Says how many rows are chosen and what can be done with them.",
  props: {
    count: {
      type: "number",
      required: true,
      description:
        "How many are chosen, on all pages. With 0 there is nothing to see. Keep the bar in the page all the same, so that it can announce the first choice.",
    },
    total: {
      type: "number",
      description: "How many could be chosen: everything that the filters leave, on all pages.",
    },
    items: {
      type: "items",
      part: "action",
      required: true,
      description: "What can be done with the chosen ones. What destroys comes last.",
      fields: {
        id: { type: "string", required: true, description: "Tells the actions apart." },
        label: {
          type: "text",
          required: true,
          description: "The verb: “Restart”. The bar says already how many.",
        },
        icon: { type: "icon", description: "An icon before the words." },
        intent: {
          type: "enum",
          values: vocabulary.intent.values,
          default: "neutral",
          description: "What pressing it means.",
        },
        disabled: { type: "boolean", description: "It cannot be done with what is chosen." },
        busy: { type: "boolean", description: "It is under way." },
        onPress: { type: "event", description: "Called when it is pressed." },
      },
    },
    onSelectAll: {
      type: "event",
      description:
        "Called when a person wants everything that the filters leave, not only what is in view. Offered while `count` is less than `total`.",
    },
    onClear: {
      type: "event",
      description: "Called when a person gives the choice up. Set `count` to 0.",
    },
  },
  parts: {
    root: {
      description: "The bar. It stays in view at the end of what it belongs to.",
      mayHide: "nothing is chosen",
    },
    count: { description: "Says how many are chosen. In the page even when it is empty." },
    tools: { description: "Holds everything that can be pressed.", when: "`count` is not 0" },
    actions: {
      description: "Holds the actions, apart from what changes the choice.",
      in: "tools",
      when: { items: true },
    },
    action: {
      description: "Holds the button of one action.",
      in: "actions",
      many: true,
      when: { items: true },
    },
  },
  states: {
    empty: { description: "Nothing is chosen.", when: { count: 0 } },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    label: {
      description: "Name of the group of buttons.",
      en: "With the selected rows",
      "zh-CN": "对所选行的操作",
    },
    count: {
      description: "How many are chosen.",
      en: "{count} selected",
      "zh-CN": "已选 {count} 项",
    },
    all: {
      description: "All that there are, on all pages, are chosen.",
      en: "All {count} selected",
      "zh-CN": "已选全部 {count} 项",
    },
    none: {
      description: "Said when the choice is given up.",
      en: "None selected",
      "zh-CN": "未选择",
    },
    selectAll: {
      description: "The button that chooses what is on other pages as well.",
      en: "Select all {total}",
      "zh-CN": "选择全部 {total} 项",
    },
    clear: {
      description: "The button that gives the choice up.",
      en: "Clear",
      "zh-CN": "取消选择",
    },
  },
} as const satisfies ComponentDefinition;

export interface BulkBarProps extends PropsOf<typeof bulkBar> {}
