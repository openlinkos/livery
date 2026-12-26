import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const tag = {
  name: "Tag",
  summary: "A label that is not a condition. Can be taken off.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What it says, in as few words as possible: “production”, “eu-central”. It also names the button that takes the tag off.",
    },
    onRemove: {
      type: "event",
      description:
        "Called when a person takes the tag off. Without it the tag has no button. The project then leaves the tag out.",
    },
  },
  parts: {
    root: { description: "The label, and the button that takes it off." },
    label: { description: "Holds the words." },
  },
  states: {},
  ownWidth: true,
  ref: { part: "root", element: "HTMLSpanElement" },
  messages: {
    remove: {
      description: "The name of the button that takes the tag off.",
      en: "Remove {label}",
      "zh-CN": "移除 {label}",
    },
  },
} as const satisfies ComponentDefinition;

export interface TagProps extends PropsOf<typeof tag> {}
