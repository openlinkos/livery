import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const factList = {
  name: "FactList",
  summary: "Names and values of one object.",
  props: {
    items: {
      type: "items",
      part: "fact",
      required: true,
      description:
        "The facts, those that identify the object first. All that this kind of object has, also those without a value here.",
      fields: {
        id: { type: "string", required: true, description: "Its ID, unique in the list." },
        label: {
          type: "text",
          required: true,
          description: "What the fact is, as a noun: “Address”, “Last sign-in”. No colon.",
        },
        value: {
          type: "node",
          description:
            "Text, or a component that shows one thing: `Code`, `StatusBadge`, `Identity`, `Tag`, `Link`. Without a value it says “None”. Give words of your own where they say more: “Never”.",
        },
      },
    },
    busy: {
      type: "boolean",
      description:
        "The values are being loaded. Facts without one keep their place instead of saying “None”.",
    },
  },
  parts: {
    root: { description: "The list. Has as many columns as there is room for." },
    fact: { description: "A name with its value.", when: { items: true }, many: true },
    label: { description: "Holds the name.", in: "fact", many: true },
    value: { description: "Holds the value.", in: "fact", many: true },
  },
  states: {
    busy: {
      shownBy: "A skeleton takes the place of what is not there yet.",
      description: "Values are being loaded.",
      when: { busy: true },
    },
    empty: {
      description: "This fact has no value, and says so.",
      on: "value",
      when: "a fact has no `value`, and the list is not `busy`",
    },
  },
  ref: { part: "root", element: "HTMLDListElement" },
  messages: {
    none: { description: "Stands in the place of a missing value.", en: "None", "zh-CN": "无" },
  },
} as const satisfies ComponentDefinition;

export interface FactListProps extends PropsOf<typeof factList> {}
